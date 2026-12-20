import { applyUci } from '../game';
import { parseBestMove, parseInfo, toWhitePov, type InfoLine, type Score } from './uci';

/**
 * Canal de comunicación con Stockfish. En el navegador es un Web Worker; en las pruebas,
 * el motor de Node. Así la clase Engine no depende de dónde corre.
 */
export interface EngineTransport {
  send(command: string): void;
  onLine(listener: (line: string) => void): void;
  terminate(): void;
}

export interface AnalysisLine {
  multipv: number;
  depth: number;
  /** Evaluación desde el punto de vista de las BLANCAS. */
  score: Score;
  /** Variante en UCI. pv[0] es la jugada recomendada. */
  pv: string[];
}

export interface AnalysisResult {
  fen: string;
  depth: number;
  /** Ordenadas: lines[0] es la mejor. */
  lines: AnalysisLine[];
  /** Mejor jugada en UCI, o null si no hay jugadas (mate/ahogado). */
  bestMove: string | null;
}

export interface AnalyzeOptions {
  /** Profundidad (por defecto 14). Ignorada si hay movetimeMs. */
  depth?: number;
  movetimeMs?: number;
  /** Cuántas variantes distintas mostrar (1–5). */
  multiPv?: number;
  /** Se llama con resultados parciales mientras piensa (para la barra y las líneas en vivo). */
  onUpdate?: (partial: AnalysisResult) => void;
}

interface PendingSearch {
  fen: string;
  side: 'w' | 'b';
  lines: Map<number, AnalysisLine>;
  depth: number;
  onUpdate?: (partial: AnalysisResult) => void;
  resolve: (r: AnalysisResult) => void;
  reject: (e: Error) => void;
  cancelled: boolean;
  /** Jugadas ya comprobadas (¿legales en `fen`?), para no recalcular en cada línea. */
  checked: Map<string, boolean>;
}

/**
 * Envoltura de Stockfish (UCI). Una búsqueda a la vez: si se pide otra, la anterior se
 * cancela (su promesa se rechaza con "cancelada").
 */
export class Engine {
  private ready: Promise<void>;
  private waiters: { match: (line: string) => boolean; resolve: () => void }[] = [];
  private current: PendingSearch | null = null;
  /** Cola para que las búsquedas no se pisen al enviar comandos. */
  private chain: Promise<unknown> = Promise.resolve();
  private multiPv = 1;
  private generation = 0;
  private disposed = false;

  constructor(private readonly transport: EngineTransport) {
    transport.onLine((line) => this.handleLine(line));
    this.ready = (async () => {
      await this.sendAndWait('uci', (l) => l === 'uciok');
      transport.send('setoption name UCI_AnalyseMode value true');
      await this.isReady();
    })();
  }

  /** Espera a que el motor esté listo para recibir órdenes. */
  async init(): Promise<void> {
    await this.ready;
  }

  /** Analiza una posición (FEN). Cancela la búsqueda anterior si la hay. */
  analyze(fen: string, options: AnalyzeOptions = {}): Promise<AnalysisResult> {
    if (this.disposed) return Promise.reject(new Error('El motor está apagado.'));
    this.stop();
    // Cada pedido tiene su turno: si llega otro antes de empezar, este ya no se ejecuta.
    const generation = ++this.generation;
    const run = this.chain.then(() => this.runSearch(fen, options, generation));
    this.chain = run.catch(() => undefined);
    return run;
  }

  /** Cambia una opción UCI (p. ej. "Skill Level"). Se aplica antes de la próxima búsqueda. */
  setOption(name: string, value: string | number | boolean): Promise<void> {
    const run = this.chain.then(async () => {
      await this.ready;
      this.transport.send(`setoption name ${name} value ${value}`);
      await this.isReady();
    });
    this.chain = run.catch(() => undefined);
    return run;
  }

  /** Detiene la búsqueda actual (su promesa se rechaza con "cancelada"). */
  stop(): void {
    if (this.current) {
      this.current.cancelled = true;
      this.transport.send('stop');
    }
  }

  dispose(): void {
    this.disposed = true;
    this.stop();
    this.transport.terminate();
  }

  // ---------- interno ----------

  private async runSearch(fen: string, options: AnalyzeOptions, generation: number): Promise<AnalysisResult> {
    const stale = () => generation !== this.generation || this.disposed;
    if (stale()) throw new Error('Análisis cancelado.');
    await this.ready;
    const multiPv = Math.max(1, Math.min(5, options.multiPv ?? 1));
    if (multiPv !== this.multiPv) {
      this.transport.send(`setoption name MultiPV value ${multiPv}`);
      this.multiPv = multiPv;
    }
    await this.isReady();
    if (stale()) throw new Error('Análisis cancelado.');
    const side = (fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
    return new Promise<AnalysisResult>((resolve, reject) => {
      this.current = { fen, side, lines: new Map(), depth: 0, onUpdate: options.onUpdate, resolve, reject, cancelled: false, checked: new Map() };
      this.transport.send(`position fen ${fen}`);
      this.transport.send(options.movetimeMs ? `go movetime ${options.movetimeMs}` : `go depth ${options.depth ?? 14}`);
    });
  }

  private isReady(): Promise<void> {
    return this.sendAndWait('isready', (l) => l === 'readyok');
  }

  /**
   * Registra la espera ANTES de enviar: algunos motores (el de Node) responden
   * de forma síncrona dentro del mismo send(), y la respuesta se perdería.
   */
  private sendAndWait(command: string, match: (line: string) => boolean): Promise<void> {
    const done = new Promise<void>((resolve) => this.waiters.push({ match, resolve }));
    this.transport.send(command);
    return done;
  }

  private handleLine(raw: string): void {
    const line = raw.trim();
    const i = this.waiters.findIndex((w) => w.match(line));
    if (i >= 0) {
      this.waiters.splice(i, 1)[0].resolve();
      return;
    }
    const search = this.current;
    if (!search) return;

    const info = parseInfo(line);
    if (info) {
      if (info.bound) return;
      this.storeLine(search, info);
      if (!search.cancelled) search.onUpdate?.(this.snapshot(search, null));
      return;
    }
    const best = parseBestMove(line);
    if (best) {
      this.current = null;
      if (search.cancelled) search.reject(new Error('Análisis cancelado.'));
      else search.resolve(this.snapshot(search, best.best));
    }
  }

  /**
   * ¿Esta línea pertenece de verdad a la búsqueda actual? Si su primera jugada no es legal en la
   * posición analizada, es un resto de una búsqueda anterior y se descarta (si no, se mostraría
   * con el signo cambiado).
   */
  private belongs(search: PendingSearch, info: InfoLine): boolean {
    const first = info.pv[0];
    if (!first) return true;
    let ok = search.checked.get(first);
    if (ok === undefined) {
      ok = applyUci(search.fen, first) !== null;
      search.checked.set(first, ok);
    }
    return ok;
  }

  private storeLine(search: PendingSearch, info: InfoLine): void {
    if (!this.belongs(search, info)) return;
    // Al empezar una profundidad nueva en la línea 1, las otras líneas quedan viejas.
    if (info.multipv === 1 && info.depth > search.depth) {
      search.depth = info.depth;
      for (const k of [...search.lines.keys()]) if (k > 1) search.lines.delete(k);
    }
    search.lines.set(info.multipv, {
      multipv: info.multipv,
      depth: info.depth,
      score: toWhitePov(info.score, search.side),
      pv: info.pv,
    });
  }

  private snapshot(search: PendingSearch, bestMove: string | null): AnalysisResult {
    const lines = [...search.lines.values()].sort((a, b) => a.multipv - b.multipv);
    return { fen: search.fen, depth: search.depth, lines, bestMove: bestMove ?? lines[0]?.pv[0] ?? null };
  }
}
