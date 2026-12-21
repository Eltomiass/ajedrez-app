import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

const tones = {
  move: [440], capture: [230, 140], check: [660, 880],
  castle: [330, 440], end: [523, 659, 784, 1047], error: [175, 130, 98],
};
export type Sound = keyof typeof tones;
let context: AudioContext | undefined;

// Safari permite activar el contexto durante el gesto que empieza la partida.
export function unlockAudio() {
  if (typeof AudioContext === 'undefined') return;
  try {
    context ??= new AudioContext();
    if (context.state !== 'running') void context.resume().catch(() => {});
  } catch { /* Audio no disponible en este dispositivo. */ }
}

export function playSound(kind: Sound) {
  unlockAudio();
  const audio = context;
  if (!audio) return;
  tones[kind].forEach((frequency, i) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime + i * (kind === 'end' ? .13 : .075);
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(.16, start + .004);
    gain.gain.exponentialRampToValueAtTime(.0001, start + (kind === 'move' ? .09 : .19));
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + .2);
  });
}

export function vibrate(kind: Sound) {
  if (!Capacitor.isNativePlatform()) return;
  const effect = kind === 'check' || kind === 'error'
    ? Haptics.notification({ type: NotificationType.Warning })
    : Haptics.impact({ style: kind === 'capture' ? ImpactStyle.Medium : ImpactStyle.Light });
  void effect.catch(() => {});
}
