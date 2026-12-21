import { Capacitor } from '@capacitor/core';
import { CapgoLLM } from '@capgo/capacitor-llm';
import { buildPrompt, type Coach, type CoachRequest } from '../blindfold';

/**
 * Profesor con Apple Intelligence (modelo de lenguaje que viene dentro del iPhone, sin internet).
 * Solo funciona en la app nativa, en iPhones compatibles con iOS 26+ y Apple Intelligence activado.
 * Cada pregunta abre un chat nuevo: el modelo tiene poca memoria (≈4.000 tokens) y así no se llena.
 */

let ready: Promise<boolean> | null = null;
let busy: Promise<unknown> = Promise.resolve();

function isAppleReady(readiness: string): boolean {
  return readiness.trim().toLowerCase() === 'ready';
}

async function prepare(): Promise<boolean> {
  if (Capacitor.getPlatform() !== 'ios') return false;
  try {
    await CapgoLLM.setModel({ path: 'Apple Intelligence' });
    const { readiness } = await CapgoLLM.getReadiness();
    return isAppleReady(readiness);
  } catch {
    return false;
  }
}

async function ask(prompt: string): Promise<string> {
  const { id } = await CapgoLLM.createChat();
  let text = '';
  return new Promise<string>((resolve, reject) => {
    const subs: Promise<{ remove: () => Promise<void> }>[] = [];
    const done = (fn: () => void) => { subs.forEach((s) => s.then((h) => h.remove()).catch(() => {})); fn(); };
    // Apple manda el texto acumulado en cada trozo (no solo lo nuevo): si el trozo ya incluye lo anterior, lo reemplaza.
    subs.push(CapgoLLM.addListener('textFromAi', (e) => {
      if (e.chatId !== id) return;
      text = e.text.startsWith(text) ? e.text : text + e.text;
    }));
    subs.push(CapgoLLM.addListener('aiFinished', (e) => { if (e.chatId === id) done(() => resolve(text)); }));
    subs.push(CapgoLLM.addListener('generationError', (e: { chatId?: string; error?: string }) => {
      if (!e.chatId || e.chatId === id) done(() => reject(new Error(e.error ?? 'Error de la IA')));
    }));
    CapgoLLM.sendMessage({ chatId: id, message: prompt }).catch((err) => done(() => reject(err)));
  });
}

export const appleCoach: Coach = {
  name: 'Apple Intelligence',
  available() {
    ready ??= prepare();
    return ready;
  },
  async say(req: CoachRequest) {
    if (!(await this.available())) throw new Error('Apple Intelligence no está disponible');
    // Una pregunta a la vez: el plugin rechaza un segundo mensaje mientras responde.
    const run = busy.then(() => ask(buildPrompt(req)));
    busy = run.catch(() => {});
    return run;
  },
};
