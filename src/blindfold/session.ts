import {
  ChessGame, PIECE_NAME, STANDARD_START_FEN, attackersOf, describePieces, hangingPieces, moveToSpeech,
  parseSpokenMove, parseUci, pieceWithArticle, type Color, type PieceType, type SpokenMove,
} from '../game';
import { classifyLoss } from '../teacher/classify';
import { HELP_TEXT, parseCommand } from './commands';
import { safeSay, type Coach, type CoachRequest } from './coach';

/**
 * Una partida a ciegas: la persona dicta (o escribe) jugadas y órdenes; la sesión responde con
 * mensajes para el chat. No sabe nada de React, micrófonos ni Stockfish: todo eso llega por `deps`.
 */

export interface Evaluation {
  /** Probabilidad de ganar de las BLANCAS (0–100). */
  whiteWin: number;
  /** Mejor jugada en UCI, si hay. */
  bestUci: string | null;
}

export interface BlindfoldDeps {
  evaluate(fen: string): Promise<Evaluation>;
  rivalMove(fen: string, priorFens: string[]): Promise<string | null>;
  coach?: Coach;
}

export interface BlindfoldOptions {
  userColor: Color;
  /** 'teacher': comenta cada jugada. 'exam': solo avisa de jugadas imposibles. */
  feedback: 'teacher' | 'exam';
  startFen?: string;
}

export type Tone = 'good' | 'info' | 'warn' | 'bad';

export interface ChatMessage {
  id: number;
  from: 'coach' | 'you' | 'rival';
  text: string;
  tone?: Tone;
  /** La interfaz debe mostrar el tablero unos segundos. */
  action?: 'peek';
}

export interface BlindfoldStats {
  moves: number;
  peeks: number;
  /** Jugadas seguidas sin espiar ni intentar jugadas imposibles. */
  streak: number;
  bestStreak: number;
  /** Jugadas imposibles: tu imagen del tablero no coincidía con la real. */
  visualizationMistakes: number;
  /** Jugadas legales pero malas (error o error grave). */
  chessMistakes: number;
}

const capital = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export class BlindfoldSession {
  readonly game: ChessGame;
  readonly stats: BlindfoldStats = { moves: 0, peeks: 0, streak: 0, bestStreak: 0, visualizationMistakes: 0, chessMistakes: 0 };
  private nextId = 1;
  private pending: SpokenMove[] | null = null;
  private lastRival = '';
  private evals = new Map<string, Evaluation>();
  private ended: string | null = null;

  constructor(readonly options: BlindfoldOptions, private readonly deps: BlindfoldDeps) {
    this.game = new ChessGame(options.startFen ?? STANDARD_START_FEN);
  }

  get fen(): string { return this.game.fen; }
  get isOver(): boolean { return this.ended !== null || this.game.isOver(); }
  get yourTurn(): boolean { return !this.isOver && this.game.turn === this.options.userColor; }

  /** Saludo y, si la persona lleva negras, la primera jugada del rival. */
  async start(): Promise<ChatMessage[]> {
    const color = this.options.userColor === 'w' ? 'blancas' : 'negras';
    const out = [await this.coach({
      topic: 'greeting',
      facts: [`El alumno juega con ${color}.`, 'Dicta jugadas como "caballo efe tres" o "e cuatro".'],
      fallback: `¡Vamos! Juegas con ${color}. Dime tu jugada, por ejemplo "e cuatro" o "caballo efe tres". Si te pierdes, pregúntame "¿dónde están mis piezas?".`,
    }, 'info')];
    if (!this.yourTurn) out.push(...await this.rivalTurn());
    return out;
  }

  /** La persona espió el tablero (con el botón). */
  notePeek(): void {
    this.stats.peeks++;
    this.stats.streak = 0;
  }

  /** Procesa lo que dijo o escribió la persona. */
  async say(text: string): Promise<ChatMessage[]> {
    const out: ChatMessage[] = [this.msg('you', text)];
    if (this.isOver) return [...out, this.msg('coach', 'La partida ya terminó. Empieza una nueva cuando quieras.', 'info')];

    const cmd = parseCommand(text, this.pending !== null);
    if (cmd) return [...out, ...await this.command(cmd)];
    if (!this.yourTurn) return [...out, this.msg('coach', 'Espera, tu rival está pensando…', 'info')];

    const parsed = parseSpokenMove(this.fen, text);
    if (parsed.kind === 'move') return [...out, ...await this.playUser(parsed.move)];
    if (parsed.kind === 'ambiguous') {
      this.pending = parsed.options;
      const list = parsed.options.map((m, i) => `${i + 1}) ${this.speakFrom(m)}`).join(', ');
      return [...out, this.msg('coach', `¿Cuál de estas? ${list}. Di "uno", "dos"… o repite la jugada completa.`, 'info')];
    }
    if (parsed.kind === 'illegal') {
      this.stats.visualizationMistakes++;
      this.stats.streak = 0;
      return [...out, await this.coach({
        topic: 'illegal',
        facts: [parsed.reason, `Lo que dijo el alumno: "${text}".`],
        fallback: parsed.reason + ' Intenta otra jugada.',
      }, 'warn')];
    }
    // No era jugada ni orden: puede ser una pregunta libre.
    return [...out, await this.coach({
      topic: 'question',
      question: text,
      facts: this.positionFacts(),
      fallback: `No te entendí. ${HELP_TEXT}`,
    }, 'info')];
  }

  // ---------------------------------------------------------------- jugadas

  private async playUser(move: SpokenMove): Promise<ChatMessage[]> {
    this.pending = null;
    const before = this.fen;
    const me = this.options.userColor;
    const beforeEval = this.options.feedback === 'teacher' ? await this.evaluate(before).catch(() => null) : null;
    const played = this.game.play({ from: move.from, to: move.to, promotion: move.promotion as never });
    if (!played) return [this.msg('coach', 'Esa jugada no se pudo hacer. Intenta de nuevo.', 'warn')];
    this.stats.moves++;
    this.stats.streak++;
    this.stats.bestStreak = Math.max(this.stats.bestStreak, this.stats.streak);

    const out: ChatMessage[] = [];
    if (beforeEval) {
      const afterEval = await this.evaluate(this.fen).catch(() => null);
      if (afterEval) out.push(await this.feedback(before, played.uci, beforeEval, afterEval, me));
    }
    if (this.game.isOver()) return [...out, await this.gameOver()];
    return [...out, ...await this.rivalTurn()];
  }

  private async feedback(before: string, uci: string, beforeEval: Evaluation, afterEval: Evaluation, me: Color): Promise<ChatMessage> {
    const pov = (e: Evaluation) => (me === 'w' ? e.whiteWin : 100 - e.whiteWin);
    const loss = Math.max(0, pov(beforeEval) - pov(afterEval));
    const kind = classifyLoss(loss);
    const best = beforeEval.bestUci;
    const bestSpeech = best && best !== uci ? moveToSpeech(before, parseUci(best)) : '';
    const facts = [`El alumno jugó ${moveToSpeech(before, parseUci(uci))}.`];
    let fallback: string;
    let tone: Tone = 'good';
    if (kind === 'buena') {
      fallback = best === uci ? '¡Exacto! Era la mejor jugada.' : 'Bien jugado.';
      facts.push(best === uci ? 'Fue la mejor jugada posible.' : 'Fue una buena jugada.');
    } else if (kind === 'imprecision') {
      tone = 'info';
      fallback = `Jugable, aunque había algo mejor${bestSpeech ? `: ${bestSpeech}` : ''}.`;
      facts.push('Fue una imprecisión pequeña.', ...(bestSpeech ? [`Mejor era: ${bestSpeech}.`] : []));
    } else {
      this.stats.chessMistakes++;
      tone = 'bad';
      const hanging = hangingPieces(this.fen, me)[0];
      const why = hanging ? `Dejaste ${pieceWithArticle(hanging.type, 'tu')} de ${hanging.square} sin buena defensa.` : '';
      fallback = `${kind === 'grave' ? '¡Cuidado, error grave!' : 'Eso fue un error.'} ${why}` +
        `${bestSpeech ? ` Mejor era ${bestSpeech}.` : ''} Si quieres, di "deshacer" y lo intentas otra vez.`;
      facts.push(kind === 'grave' ? 'Fue un error grave.' : 'Fue un error.', ...(why ? [why] : []),
        ...(bestSpeech ? [`Mejor era: ${bestSpeech}.`] : []), 'El alumno puede decir "deshacer".');
    }
    return this.coach({ topic: 'feedback', facts, fallback: fallback.replace(/\s+/g, ' ').trim() }, tone);
  }

  private async rivalTurn(): Promise<ChatMessage[]> {
    const fen = this.fen;
    const priorFens = this.priorFens();
    let uci: string | null = null;
    try { uci = await this.deps.rivalMove(fen, priorFens); } catch { /* sin motor */ }
    const input = uci ? parseUci(uci) : null;
    const played = input ? this.game.play(input) : null;
    if (!played) return [this.msg('coach', 'Tu rival no pudo pensar su jugada. Intenta de nuevo con una partida nueva.', 'warn')];
    this.lastRival = capital(moveToSpeech(fen, parseUci(played.uci)));
    const out = [this.msg('rival', `${this.lastRival}.`)];
    if (this.game.isOver()) out.push(await this.gameOver());
    return out;
  }

  private async gameOver(): Promise<ChatMessage> {
    const status = this.game.status();
    let text: string;
    if (this.ended) text = this.ended;
    else if (status.kind === 'checkmate') text = status.winner === this.options.userColor ? '¡Jaque mate! Ganaste a ciegas. 🎉' : 'Jaque mate. Esta vez ganó tu rival.';
    else text = 'La partida terminó en tablas.';
    this.ended = text;
    const s = this.stats;
    const facts = [text, `Jugadas: ${s.moves}. Veces que espió: ${s.peeks}. Mejor racha sin errores de visualización: ${s.bestStreak}.`];
    return this.coach({ topic: 'game-over', facts, fallback: `${text} Hiciste ${s.moves} jugadas, espiaste ${s.peeks} veces y tu mejor racha fue de ${s.bestStreak}.` }, 'info');
  }

  // ---------------------------------------------------------------- órdenes

  private async command(cmd: NonNullable<ReturnType<typeof parseCommand>>): Promise<ChatMessage[]> {
    const me = this.options.userColor;
    const rival: Color = me === 'w' ? 'b' : 'w';
    switch (cmd.kind) {
      case 'choose': {
        const move = this.pending?.[cmd.index];
        if (!move) return [this.msg('coach', 'Ese número no estaba en la lista. Repite la jugada completa.', 'warn')];
        return this.playUser(move);
      }
      case 'my-pieces': return [this.msg('coach', `Tus piezas: ${describePieces(this.fen, me)}.`, 'info')];
      case 'rival-pieces': return [this.msg('coach', `Piezas de tu rival: ${describePieces(this.fen, rival)}.`, 'info')];
      case 'repeat': return [this.msg('coach', this.lastRival ? `Tu rival jugó: ${this.lastRival}.` : 'Tu rival todavía no ha jugado.', 'info')];
      case 'attackers': {
        const list = (c: Color) => attackersOf(this.fen, cmd.square, c).map((p) => `${PIECE_NAME[p.type]} de ${p.square}`);
        const mine = list(me), theirs = list(rival);
        const text = `Sobre ${cmd.square}: ${mine.length ? `tú tienes ${mine.join(', ')}` : 'tú no tienes ninguna pieza'}; ` +
          `${theirs.length ? `tu rival tiene ${theirs.join(', ')}` : 'tu rival no tiene ninguna'}.`;
        return [this.msg('coach', text, 'info')];
      }
      case 'hint': {
        if (!this.yourTurn) return [this.msg('coach', 'Ahora no es tu turno.', 'info')];
        const best = (await this.evaluate(this.fen).catch(() => null))?.bestUci;
        if (!best) return [this.msg('coach', 'No pude calcular una pista ahora.', 'warn')];
        const from = best.slice(0, 2);
        const piece = this.game.pieceAt(from)?.type as PieceType | undefined;
        const fallback = piece ? `Pista: piensa en ${pieceWithArticle(piece, 'tu')} de ${from}.` : 'Pista: busca jugadas que ataquen.';
        return [await this.coach({ topic: 'hint', facts: [fallback], fallback }, 'info')];
      }
      case 'undo': {
        if (this.ended) return [this.msg('coach', 'La partida ya terminó.', 'info')];
        // Deshace la del rival y la tuya, para que vuelva a ser tu turno.
        const mine = this.game.snapshot().history.filter((m) => m.color === me).length;
        if (!mine) return [this.msg('coach', 'No hay jugadas tuyas para deshacer.', 'info')];
        if (this.game.turn === me) this.game.undo(); // primero la respuesta del rival
        this.game.undo();
        this.pending = null;
        this.lastRival = this.lastRivalFromHistory();
        return [this.msg('coach', 'Listo, deshice tu última jugada. Vuelve a intentarlo.', 'info')];
      }
      case 'resign': {
        this.ended = 'Te rendiste. ¡La próxima será!';
        return [await this.gameOver()];
      }
      case 'peek': {
        this.notePeek();
        return [{ ...this.msg('coach', 'Te muestro el tablero unos segundos. 👀', 'info'), action: 'peek' }];
      }
      case 'help': return [this.msg('coach', HELP_TEXT, 'info')];
    }
  }

  // ---------------------------------------------------------------- utilidades

  private async evaluate(fen: string): Promise<Evaluation> {
    const cached = this.evals.get(fen);
    if (cached) return cached;
    const e = await this.deps.evaluate(fen);
    this.evals.set(fen, e);
    return e;
  }

  /** Última jugada del rival según el historial actual (tras deshacer). */
  private lastRivalFromHistory(): string {
    const history = this.game.snapshot().history;
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].color === this.options.userColor) continue;
      const before = i === 0 ? this.game.initialFen : history[i - 1].fenAfter;
      return capital(moveToSpeech(before, parseUci(history[i].uci)));
    }
    return '';
  }

  private priorFens(): string[] {
    const history = this.game.snapshot().history;
    return [this.game.initialFen, ...history.map((m) => m.fenAfter)].slice(0, -1);
  }

  private positionFacts(): string[] {
    const me = this.options.userColor;
    const rival: Color = me === 'w' ? 'b' : 'w';
    return [
      `El alumno juega con ${me === 'w' ? 'blancas' : 'negras'}. ${this.yourTurn ? 'Le toca al alumno.' : 'Le toca al rival.'}`,
      `Piezas del alumno: ${describePieces(this.fen, me)}.`,
      `Piezas del rival: ${describePieces(this.fen, rival)}.`,
      ...(this.lastRival ? [`Última jugada del rival: ${this.lastRival}.`] : []),
    ];
  }

  private speakFrom(m: SpokenMove): string {
    const piece = this.game.pieceAt(m.from)?.type as PieceType | undefined;
    return `${piece ? PIECE_NAME[piece] : 'pieza'} de ${m.from} a ${m.to}`;
  }

  private async coach(req: CoachRequest, tone: Tone): Promise<ChatMessage> {
    return this.msg('coach', await safeSay(this.deps.coach, req), tone);
  }

  private msg(from: ChatMessage['from'], text: string, tone?: Tone): ChatMessage {
    return { id: this.nextId++, from, text, tone };
  }
}
