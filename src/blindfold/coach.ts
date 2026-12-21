/**
 * El "profesor" del modo a ciegas. Regla de oro: el motor y chess.js deciden qué es verdad;
 * el profesor solo lo cuenta con palabras. Si hay una IA local (Apple Intelligence) la usamos
 * para que suene natural, pero si dice algo que no está en los hechos, se descarta y se usa
 * la frase preparada (fallback).
 */

export type CoachTopic = 'greeting' | 'feedback' | 'illegal' | 'rival' | 'question' | 'hint' | 'game-over';

export interface CoachRequest {
  lang?: 'es' | 'en';
  topic: CoachTopic;
  /** Hechos verificados (frases cortas en el idioma elegido). La IA no puede salirse de aquí. */
  facts: string[];
  /** Lo que se dice si no hay IA o si la IA falla. */
  fallback: string;
  /** Pregunta libre de la persona (solo en topic 'question'). */
  question?: string;
}

export interface Coach {
  readonly name: string;
  available(): Promise<boolean>;
  /** Devuelve el texto a decir. Puede lanzar error: lo maneja `safeSay`. */
  say(req: CoachRequest): Promise<string>;
}

/** Profesor sin IA: dice las frases preparadas. Funciona siempre. */
export const templateCoach: Coach = {
  name: 'Profesor clásico',
  available: async () => true,
  say: async (req) => req.fallback,
};

const SYSTEM = [
  'Eres un profesor de ajedrez amable que enseña a jugar a ciegas (sin ver el tablero) a un principiante.',
  'Hablas en español de México, en frases cortas y claras, como si hablaras en voz alta.',
  'Usa SOLO los hechos que te doy. Nunca inventes jugadas, piezas ni casillas.',
  'No uses notación como Nf3: di "caballo a f3". Máximo 2 frases.',
].join(' ');

const TASK: Record<CoachTopic, string> = {
  greeting: 'Da la bienvenida y explica en una frase cómo dictar jugadas.',
  feedback: 'Comenta la jugada que acaba de hacer el alumno con base en los hechos. Si fue un error, explícalo con cariño.',
  illegal: 'Explica por qué la jugada no se puede hacer, para que el alumno corrija su imagen mental del tablero.',
  rival: 'Anuncia la jugada del rival.',
  question: 'Responde la pregunta del alumno usando solo los hechos. Si los hechos no alcanzan, dilo y sugiere preguntar "dónde están mis piezas".',
  hint: 'Da una pista sin decir la jugada exacta.',
  'game-over': 'Cierra la partida con un comentario breve y motivador.',
};

const englishTasks: Record<CoachTopic, string> = {
  greeting: 'Welcome the student and explain how to dictate moves.',
  feedback: 'Comment on the move. Explain any mistake kindly.',
  illegal: 'Explain why the move is illegal to help the student visualize the board.',
  rival: 'Announce the opponent’s move.',
  question: 'Answer from the facts. If insufficient, say so and suggest asking “where are my pieces?”.',
  hint: 'Give a hint without naming the exact move.',
  'game-over': 'Close with a brief encouraging comment.',
};

/** Arma el mensaje para la IA. */
export function buildPrompt(req: CoachRequest): string {
  if (req.lang === 'en') return [
    'You are a friendly blindfold chess coach for beginners. Speak clear American English.',
    'Use ONLY the verified facts. Never invent moves, pieces or squares. Never use SAN notation.',
    'Say “knight to f three”. Use at most two sentences. Output only the spoken response.',
    englishTasks[req.topic], 'Facts:', ...req.facts.map(f => '- ' + f),
    ...(req.question ? ['Student question: ' + JSON.stringify(req.question)] : []),
  ].join('\n');
  return `${SYSTEM}\n\nTarea: ${TASK[req.topic]}\n\nHechos:\n${req.facts.map((f) => `- ${f}`).join('\n')}` +
    (req.question ? `\n\nPregunta del alumno: "${req.question}"` : '') +
    `\n\nResponde solo con lo que dirías en voz alta.`;
}

const SQUARE = /\b[a-h][1-8]\b/g;

/** ¿La respuesta se ciñe a los hechos? (no menciona casillas nuevas y no es demasiado larga) */
export function isGrounded(answer: string, req: CoachRequest): boolean {
  const text = answer.trim();
  if (!text || text.length > 420) return false;
  const known = new Set([...req.facts.join(' ').matchAll(SQUARE), ...req.fallback.matchAll(SQUARE)].map((m) => m[0]));
  for (const m of text.toLowerCase().matchAll(SQUARE)) if (!known.has(m[0])) return false;
  // Notación inglesa (Nf3, Bxe5) delata que se puso a "jugar" por su cuenta.
  if (/\b(?:[NBRQK][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8]|[a-h][18]=[QRBN]|O-O(?:-O)?)\b/.test(text)) return false;
  return true;
}

/** Pide el texto al profesor con IA; si tarda, falla o inventa, usa la frase preparada. */
export async function safeSay(coach: Coach | undefined, req: CoachRequest, timeoutMs = 9000): Promise<string> {
  if (!coach || coach === templateCoach) return req.fallback;
  try {
    const answer = await Promise.race([
      coach.say(req),
      new Promise<string>((_, reject) => setTimeout(() => reject(new Error('tiempo')), timeoutMs)),
    ]);
    // Máximo 2 frases, y sin frases repetidas (a veces el modelo se queda en bucle).
    const sentences = answer.trim().match(/[^.!?¡¿]*[¡¿]?[^.!?]*[.!?]+|[^.!?]+$/g)?.map((x) => x.trim()).filter(Boolean) ?? [];
    if (new Set(sentences).size < sentences.length) return req.fallback;
    const short = sentences.slice(0, 2).join(' ');
    return isGrounded(short, req) ? short : req.fallback;
  } catch {
    return req.fallback;
  }
}
