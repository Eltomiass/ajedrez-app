import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { Capacitor } from '@capacitor/core';

/** Idioma de la voz: 'es-MX' (español) o 'en-US' (inglés). */
export type VoiceLang = 'es-MX' | 'en-US';
let lang: VoiceLang = 'es-MX';
export function setVoiceLang(value: VoiceLang) { lang = value; }
const unavailable = 'El reconocimiento de voz no está disponible. Escribe tu jugada.';
const retry = 'No pude oírte. Revisa el permiso del micrófono o escribe tu jugada.';
type Recognizer = new () => {
  lang: string;
  maxAlternatives: number;
  onresult(event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }): void;
  onerror(): void;
  onend(): void;
  start(): void;
  abort(): void;
};
type Options = { signal?: AbortSignal };

async function nativeMatches(signal?: AbortSignal) {
  if (!(await SpeechRecognition.available()).available) throw new Error(unavailable);
  let permission = await SpeechRecognition.checkPermissions();
  if (permission.speechRecognition !== 'granted') permission = await SpeechRecognition.requestPermissions();
  if (permission.speechRecognition !== 'granted') throw new Error('Permite el uso del micrófono y el reconocimiento de voz en Ajustes.');
  signal?.throwIfAborted();
  const stop = () => { void SpeechRecognition.stop().catch(() => {}); };
  signal?.addEventListener('abort', stop);
  if (Capacitor.getPlatform() === 'android') {
    // En Android el plugin sí entrega el resultado final por sí solo.
    try {
      const result = await SpeechRecognition.start({ language: lang, maxResults: 3, partialResults: false, popup: false });
      return result.matches ?? [];
    } finally { signal?.removeEventListener('abort', stop); }
  }
  // En iPhone el plugin solo entrega el resultado final cuando se apaga el micrófono, así que escuchamos
  // resultados parciales y apagamos nosotros: 1,3 s de silencio tras la última palabra (máximo 10 s).
  let latest: string[] = [];
  let silence: ReturnType<typeof setTimeout> | undefined;
  let finish: () => void = () => {};
  const done = new Promise<void>(resolve => { finish = resolve; });
  const cap = setTimeout(() => finish(), 10000);
  const partial = await SpeechRecognition.addListener('partialResults', (data: { matches?: string[] }) => {
    if (data.matches?.length) latest = data.matches;
    clearTimeout(silence);
    silence = setTimeout(() => finish(), 1300);
  });
  const state = await SpeechRecognition.addListener('listeningState', (data: { status: string }) => {
    if (data.status === 'stopped') finish();
  });
  signal?.addEventListener('abort', finish);
  try {
    await SpeechRecognition.start({ language: lang, maxResults: 3, partialResults: true, popup: false });
    await done;
    return latest;
  } finally {
    clearTimeout(cap);
    clearTimeout(silence);
    signal?.removeEventListener('abort', stop);
    signal?.removeEventListener('abort', finish);
    await partial.remove().catch(() => {});
    await state.remove().catch(() => {});
    await SpeechRecognition.stop().catch(() => {});
  }
}

function webMatches(signal?: AbortSignal) {
  const browser = window as Window & { SpeechRecognition?: Recognizer; webkitSpeechRecognition?: Recognizer };
  const Recognition = browser.SpeechRecognition || browser.webkitSpeechRecognition;
  if (!Recognition) throw new Error(unavailable);
  const mic = new Recognition();
  const stop = () => mic.abort();
  return new Promise<string[]>((resolve, reject) => {
    mic.lang = lang;
    mic.maxAlternatives = 3;
    mic.onresult = event => resolve(Array.from(event.results[0], match => match.transcript));
    mic.onerror = () => reject(new Error(retry));
    mic.onend = () => resolve([]);
    signal?.addEventListener('abort', stop);
    mic.start();
  }).finally(() => signal?.removeEventListener('abort', stop));
}

export async function listenAll({ signal }: Options = {}): Promise<string[]> {
  try {
    signal?.throwIfAborted();
    const matches = await (Capacitor.isNativePlatform() ? nativeMatches(signal) : webMatches(signal));
    const phrases = matches.map(text => text.trim()).filter(Boolean);
    if (phrases.length) return phrases;
  } catch (error) {
    if (error instanceof Error && (error.message === unavailable || error.message.startsWith('Permite'))) throw error;
  }
  throw new Error(retry);
}

export async function listen(opts?: Options) {
  return (await listenAll(opts))[0];
}

export async function speak(input: string): Promise<void> {
  const text = input.replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]/gu, '').trim();
  if (!text) return;
  if (Capacitor.isNativePlatform()) {
    await TextToSpeech.speak({ text, lang, rate: 1.0 });
    return;
  }
  if (!window.speechSynthesis) throw new Error('Lectura de voz no disponible.');
  return new Promise((resolve, reject) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.onend = () => resolve();
    utterance.onerror = () => reject(new Error('Falló la lectura.'));
    window.speechSynthesis.speak(utterance);
  });
}

export async function stopSpeaking() {
  if (Capacitor.isNativePlatform()) await TextToSpeech.stop();
  else window.speechSynthesis?.cancel();
}
