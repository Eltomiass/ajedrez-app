// @vitest-environment jsdom
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { Capacitor } from '@capacitor/core';
import { afterEach, expect, it, vi } from 'vitest';
import { listen, listenAll, speak, stopSpeaking } from './speech';

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: vi.fn(() => true) } }));
vi.mock('@capacitor-community/speech-recognition', () => ({
  SpeechRecognition: {
    available: async () => ({ available: true }),
    checkPermissions: async () => ({ speechRecognition: 'prompt' }),
    requestPermissions: vi.fn(async () => ({ speechRecognition: 'granted' })),
    start: vi.fn(async () => ({ matches: [' e cuatro ', 'e4'] })),
  },
}));
vi.mock('@capacitor-community/text-to-speech', () => ({
  TextToSpeech: { speak: vi.fn(), stop: vi.fn() },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it('pide permiso y usa español de México para dictar y leer sin emojis', async () => {
  expect(await listenAll()).toEqual(['e cuatro','e4']);
  expect(SpeechRecognition.requestPermissions).toHaveBeenCalledOnce();
  expect(SpeechRecognition.start).toHaveBeenCalledWith({
    language: 'es-MX', maxResults: 3, partialResults: false, popup: false,
  });
  await speak('Ve a e4 👀');
  expect(TextToSpeech.speak).toHaveBeenCalledWith({ text: 'Ve a e4', lang: 'es-MX', rate: 1 });
  await stopSpeaking();
  expect(TextToSpeech.stop).toHaveBeenCalledOnce();
});

it('explica cómo habilitar el permiso denegado', async () => {
  vi.mocked(SpeechRecognition.requestPermissions).mockResolvedValueOnce({ speechRecognition: 'denied' });
  await expect(listen()).rejects.toThrow(/micrófono/);
  expect(SpeechRecognition.start).not.toHaveBeenCalled();
});

it('ofrece escritura sin reconocimiento y acepta la variante webkit', async () => {
  vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);
  await expect(listen()).rejects.toThrow(/Escribe tu jugada/);
  vi.stubGlobal('webkitSpeechRecognition', class {
    lang = '';
    onresult!: (event: unknown) => void;
    start() {
      this.onresult({ results: [[{ transcript: 'caballo efe tres' }, { transcript: 'Cf3' }]] });
    }
  });
  expect(await listen()).toBe('caballo efe tres');
});
