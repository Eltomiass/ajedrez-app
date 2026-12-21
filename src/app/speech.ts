import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { Capacitor } from '@capacitor/core';

const lang = 'es-MX';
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
  try {
    const result = await SpeechRecognition.start({ language: lang, maxResults: 3, partialResults: false, popup: false });
    return result.matches ?? [];
  } finally { signal?.removeEventListener('abort', stop); }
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
