import {
  englishPieces, type Lang, ChessGame, PIECE_NAME, STANDARD_START_FEN, attackersOf, describePieces, hangingPieces, moveToSpeech,
  parseSpokenMove, parseUci, pieceWithArticle, type Color, type PieceType, type SpokenMove,
} from '../game';
import { classifyLoss } from '../teacher/classify';
import { messages } from './i18n';
import { parseCommand } from './commands';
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
  lang?: Lang;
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
  voiceOnly?: boolean;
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

  private get lang() { return this.options.lang ?? 'es'; }
  private get en() { return this.lang === 'en'; }
  private get t() { return messages[this.lang]; }
  get fen(): string { return this.game.fen; }
  get isOver(): boolean { return this.ended !== null || this.game.isOver(); }
  get yourTurn(): boolean { return !this.isOver && this.game.turn === this.options.userColor; }

  /** Saludo y, si la persona lleva negras, la primera jugada del rival. */
  async start(): Promise<ChatMessage[]> {
    const white = this.options.userColor === 'w';
    const color = this.en ? white ? 'White' : 'Black' : white ? 'blancas' : 'negras';
    const out = [await this.coach({
      topic: 'greeting',
      facts: this.en ? [`The student plays as ${color}.`, 'Dictate moves like “knight to f three” or “e four”.'] : [`El alumno juega con ${color}.`, 'Dicta jugadas como "caballo efe tres" o "e cuatro".'],
      fallback: this.en ? `You play as ${color}. Say “e four” or “knight to f three”, or ask “where are my pieces?”` : `¡Vamos! Juegas con ${color}. Dime tu jugada, por ejemplo "e cuatro" o "caballo efe tres". Si te pierdes, pregúntame "¿dónde están mis piezas?".`,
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
    if (this.isOver) return [...out, this.msg('coach', this.t.over, 'info')];

    const cmd = parseCommand(text, this.pending !== null, this.lang);
    if (cmd) return [...out, ...await this.command(cmd)];
    if (!this.yourTurn) return [...out, this.msg('coach', this.t.wait, 'info')];

    const parsed = parseSpokenMove(this.fen, text, this.lang);
    if (parsed.kind === 'move') return [...out, ...await this.playUser(parsed.move)];
    if (parsed.kind === 'ambiguous') {
      this.pending = parsed.options;
      const list = parsed.options.map((m, i) => `${i + 1}) ${this.speakFrom(m)}`).join(', ');
      return [...out, this.msg('coach', this.en ? `Which one? ${list}. Say “one”, “two” or repeat the full move.` : `¿Cuál de estas? ${list}. Di "uno", "dos"… o repite la jugada completa.`, 'info')];
    }
    if (parsed.kind === 'illegal') {
      this.stats.visualizationMistakes++;
      this.stats.streak = 0;
      return [...out, await this.coach({
        topic: 'illegal',
        facts: [parsed.reason],
        fallback: parsed.reason + this.t.retry,
      }, 'warn')];
    }
    // No era jugada ni orden: puede ser una pregunta libre.
    return [...out, await this.coach({
      topic: 'question',
      question: text,
      facts: this.positionFacts(),
      fallback: this.t.unknown + this.t.help,
    }, 'info')];
  }

  // ---------------------------------------------------------------- jugadas

  private async playUser(move: SpokenMove): Promise<ChatMessage[]> {
    this.pending = null;
    const before = this.fen;
    const me = this.options.userColor;
    const beforeEval = this.options.feedback === 'teacher' ? await this.evaluate(before).catch(() => null) : null;
    const played = this.game.play({ from: move.from, to: move.to, promotion: move.promotion as never });
    if (!played) return [this.msg('coach', this.t.failed, 'warn')];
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
    const bestSpeech = best && best !== uci ? moveToSpeech(before, parseUci(best), this.lang) : '';
    const facts = [`${this.en ? "The student played" : "El alumno jugó"} ${moveToSpeech(before, parseUci(uci), this.lang)}.`];
    let fallback: string;
    let tone: Tone = 'good';
    if (kind === 'buena') {
      fallback = best === uci ? this.t.perfect : this.t.good;
      facts.push(best === uci ? this.t.best : this.t.fine);
    } else if (kind === 'imprecision') {
      tone = 'info';
      fallback = this.en ? `Playable, but there was a better move${bestSpeech ? ": " + bestSpeech : ""}.` : `Jugable, aunque había algo mejor${bestSpeech ? `: ${bestSpeech}` : ''}.`;
      facts.push(this.t.inaccuracy, ...(bestSpeech ? [this.en ? `Better move: ${bestSpeech}.` : `Mejor era: ${bestSpeech}.`] : []));
    } else {
      this.stats.chessMistakes++;
      tone = 'bad';
      const hanging = hangingPieces(this.fen, me)[0];
      const why = hanging ? this.en ? `You left your ${englishPieces[hanging.type]} on ${hanging.square} poorly defended.` : `Dejaste ${pieceWithArticle(hanging.type, 'tu')} de ${hanging.square} sin buena defensa.` : '';
      fallback = `${kind === 'grave' ? this.t.blunder : this.t.mistake} ${why}` +
        (this.en ? `${bestSpeech ? ` Better was ${bestSpeech}.` : ""} Say “undo” to try again.` : `${bestSpeech ? ` Mejor era ${bestSpeech}.` : ''} Si quieres, di "deshacer" y lo intentas otra vez.`);
      facts.push(kind === 'grave' ? this.t.grave : this.t.error, ...(why ? [why] : []),
        ...(bestSpeech ? [this.en ? `Better move: ${bestSpeech}.` : `Mejor era: ${bestSpeech}.`] : []), this.t.canUndo);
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
    if (!played) return [this.msg('coach', this.t.engine, 'warn')];
    this.lastRival = capital(moveToSpeech(fen, parseUci(played.uci), this.lang));
    const out = [this.msg('rival', `${this.lastRival}.`)];
    if (this.game.isOver()) out.push(await this.gameOver());
    return out;
  }

  private async gameOver(): Promise<ChatMessage> {
    const status = this.game.status();
    let text: string;
    if (this.ended) text = this.ended;
    else if (status.kind === 'checkmate') text = status.winner === this.options.userColor ? this.t.win : this.t.loss;
    else text = this.t.draw;
    this.ended = text;
    const s = this.stats;
    const facts = [text, this.en ? `Moves: ${s.moves}. Peeks: ${s.peeks}. Best streak: ${s.bestStreak}.` : `Jugadas: ${s.moves}. Veces que espió: ${s.peeks}. Mejor racha sin errores de visualización: ${s.bestStreak}.`];
    const message = await this.coach({ topic: 'game-over', facts, fallback: this.en ? facts.join(' ') : `${text} Hiciste ${s.moves} jugadas, espiaste ${s.peeks} veces y tu mejor racha fue de ${s.bestStreak}.` }, 'info');
    return { ...message, voiceOnly: true };
  }

  // ---------------------------------------------------------------- órdenes

  private async command(cmd: NonNullable<ReturnType<typeof parseCommand>>): Promise<ChatMessage[]> {
    const me = this.options.userColor;
    const rival: Color = me === 'w' ? 'b' : 'w';
    switch (cmd.kind) {
      case 'choose': {
        const move = this.pending?.[cmd.index];
        if (!move) return [this.msg('coach', this.t.choice, 'warn')];
        return this.playUser(move);
      }
      case 'my-pieces': return [this.msg('coach', this.en ? `Your pieces: ${describePieces(this.fen, me, this.lang)}.` : `Tus piezas: ${describePieces(this.fen, me)}.`, 'info')];
      case 'rival-pieces': return [this.msg('coach', this.en ? `Opponent’s pieces: ${describePieces(this.fen, rival, this.lang)}.` : `Piezas de tu rival: ${describePieces(this.fen, rival)}.`, 'info')];
      case 'repeat': return [this.msg('coach', this.lastRival ? this.en ? `Your opponent played ${this.lastRival}.` : `Tu rival jugó: ${this.lastRival}.` : this.t.noMove, 'info')];
      case 'attackers': {
        const list = (c: Color) => attackersOf(this.fen, cmd.square, c).map((p) => this.en ? `${englishPieces[p.type]} on ${p.square}` : `${PIECE_NAME[p.type]} de ${p.square}`);
        const mine = list(me), theirs = list(rival);
        const text = this.en ? `Attacking ${cmd.square}. You: ${mine.join(", ") || "none"}. Opponent: ${theirs.join(", ") || "none"}.` : `Sobre ${cmd.square}: ${mine.length ? `tú tienes ${mine.join(', ')}` : 'tú no tienes ninguna pieza'}; ` +
          `${theirs.length ? `tu rival tiene ${theirs.join(', ')}` : 'tu rival no tiene ninguna'}.`;
        return [this.msg('coach', text, 'info')];
      }
      case 'hint': {
        if (!this.yourTurn) return [this.msg('coach', this.t.turn, 'info')];
        const best = (await this.evaluate(this.fen).catch(() => null))?.bestUci;
        if (!best) return [this.msg('coach', this.t.noHint, 'warn')];
        const from = best.slice(0, 2);
        const piece = this.game.pieceAt(from)?.type as PieceType | undefined;
        const fallback = this.en ? (piece ? `Hint: think about your ${englishPieces[piece]} on ${from}.` : 'Hint: look for attacking moves.') : piece ? `Pista: piensa en ${pieceWithArticle(piece, 'tu')} de ${from}.` : 'Pista: busca jugadas que ataquen.';
        return [await this.coach({ topic: 'hint', facts: [fallback], fallback }, 'info')];
      }
      case 'undo': {
        // Deshace la del rival y la tuya, para que vuelva a ser tu turno.
        const mine = this.game.snapshot().history.filter((m) => m.color === me).length;
        if (!mine) return [this.msg('coach', this.t.noUndo, 'info')];
        if (this.game.turn === me) this.game.undo(); // primero la respuesta del rival
        this.game.undo();
        this.pending = null;
        this.lastRival = this.lastRivalFromHistory();
        return [this.msg('coach', this.t.undo, 'info')];
      }
      case 'resign': {
        this.ended = this.t.resign;
        return [await this.gameOver()];
      }
      case 'peek': {
        this.notePeek();
        return [{ ...this.msg('coach', this.t.peek, 'info'), action: 'peek' }];
      }
      case 'help': return [this.msg('coach', this.t.help, 'info')];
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
      return capital(moveToSpeech(before, parseUci(history[i].uci), this.lang));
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
    if (this.en) return [
      `The student plays as ${me === 'w' ? 'White' : 'Black'}. It is the ${this.yourTurn ? 'student’s' : 'opponent’s'} turn.`,
      `Student pieces: ${describePieces(this.fen, me, this.lang)}.`,
      `Opponent pieces: ${describePieces(this.fen, rival, this.lang)}.`,
      ...(this.lastRival ? [`Last opponent move: ${this.lastRival}.`] : []),
    ];
    return [
      `El alumno juega con ${me === 'w' ? 'blancas' : 'negras'}. ${this.yourTurn ? 'Le toca al alumno.' : 'Le toca al rival.'}`,
      `Piezas del alumno: ${describePieces(this.fen, me)}.`,
      `Piezas del rival: ${describePieces(this.fen, rival)}.`,
      ...(this.lastRival ? [`Última jugada del rival: ${this.lastRival}.`] : []),
    ];
  }

  private speakFrom(m: SpokenMove): string {
    const piece = this.game.pieceAt(m.from)?.type as PieceType | undefined;
    if (this.en) return `${piece ? englishPieces[piece] : "piece"} from ${m.from} to ${m.to}`;
    return `${piece ? PIECE_NAME[piece] : 'pieza'} de ${m.from} a ${m.to}`;
  }

  private async coach(req: CoachRequest, tone: Tone): Promise<ChatMessage> {
    return this.msg('coach', await safeSay(this.deps.coach, { ...req, lang: this.lang }), tone);
  }

  private msg(from: ChatMessage['from'], text: string, tone?: Tone): ChatMessage {
    return { id: this.nextId++, from, text, tone };
  }
}
