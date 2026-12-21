import { englishSquare, type Lang, normalizeSpeech } from '../game';

/** Órdenes que la persona puede decir en vez de una jugada. */
export type Command =
  | { kind: 'my-pieces' }
  | { kind: 'rival-pieces' }
  | { kind: 'repeat' }
  | { kind: 'attackers'; square: string }
  | { kind: 'hint' }
  | { kind: 'undo' }
  | { kind: 'resign' }
  | { kind: 'peek' }
  | { kind: 'help' }
  | { kind: 'choose'; index: number };

const ORDINALS: Record<string, number> = {
  uno: 0, primero: 0, primera: 0, '1': 0, dos: 1, segundo: 1, segunda: 1, '2': 1,
  tres: 2, tercero: 2, tercera: 2, '3': 2, cuatro: 3, cuarto: 3, cuarta: 3, '4': 3,
};

/** Reconoce una orden. Devuelve null si parece una jugada (o una pregunta libre). */
export function parseCommand(text: string, awaitingChoice = false, lang: Lang = 'es'): Command | null {
  const t = normalizeSpeech(text);
  const has = (...words: string[]) => words.some((w) => t.includes(w));
  if (lang === 'en') {
    const choices = [['one','first','1'], ['two','second','2'], ['three','third','3'], ['four','fourth','4']];
    const index = choices.findIndex(group => group.includes(t));
    if (awaitingChoice && index >= 0) return { kind: 'choose', index };
    if (has('my pieces')) return { kind: 'my-pieces' };
    if (/opponent(?: s)? pieces/.test(t)) return { kind: 'rival-pieces' };
    const attack = t.match(/(?:what|who) (?:attacks|defends) (.+)$/);
    const square = attack && englishSquare(attack[1]);
    if (square) return { kind: 'attackers', square };
    if (has('show board', 'show the board', 'peek')) return { kind: 'peek' };
    for (const kind of ['repeat', 'hint', 'undo', 'resign', 'help'] as const) {
      if (t.split(' ').includes(kind)) return { kind };
    }
    return null;
  }
  if (awaitingChoice) {
    const words = t.split(' ');
    for (const w of words) if (w in ORDINALS && words.length <= 3) return { kind: 'choose', index: ORDINALS[w] };
  }
  if (has('me rindo', 'abandono', 'rendirme')) return { kind: 'resign' };
  if (has('deshacer', 'deshaz', 'me equivoque', 'regresa la jugada', 'atras')) return { kind: 'undo' };
  if (has('espiar', 'espia', 'ver tablero', 'ver el tablero', 'mostrar tablero', 'ensename el tablero')) return { kind: 'peek' };
  if (has('pista', 'ayudame', 'que juego', 'que me recomiendas', 'que hago')) return { kind: 'hint' };
  if (has('que puedo decir', 'comandos', 'instrucciones', 'como funciona')) return { kind: 'help' };
  if (has('repite', 'repetir', 'que jugo', 'que jugaste', 'ultima jugada', 'no escuche')) return { kind: 'repeat' };
  if (has('sus piezas', 'piezas del rival', 'piezas rivales', 'piezas de mi rival', 'donde estan las piezas negras', 'donde estan las piezas blancas')) return { kind: 'rival-pieces' };
  if (has('mis piezas', 'donde estan mis', 'donde esta mi', 'mi posicion', 'que tengo')) return { kind: 'my-pieces' };
  const attack = t.match(/(?:que|quien|quienes) (?:ataca|atacan|defiende|defienden|ve|ven)(?: a| la| el| en)* ([a-h]) ?([1-8])/);
  if (attack) return { kind: 'attackers', square: attack[1] + attack[2] };
  return null;
}

export const HELP_TEXT =
  'Dime tu jugada, por ejemplo "caballo efe tres" o "e cuatro". También puedes decir: ' +
  '"¿dónde están mis piezas?", "piezas del rival", "repite", "¿qué ataca e cinco?", "pista", "espiar", "deshacer" o "me rindo".';
