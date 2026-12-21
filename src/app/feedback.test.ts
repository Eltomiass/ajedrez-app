import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { expect, it, vi } from 'vitest';
import { playSound, vibrate } from './feedback';

vi.mock('@capacitor/haptics', async importOriginal => ({
  ...await importOriginal<typeof import('@capacitor/haptics')>(),
  Haptics: { impact: vi.fn(async () => {}), notification: vi.fn(async () => {}) },
}));

it('omite vibración en web y usa las intensidades nativas correspondientes', () => {
  const native = vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
  try {
    vibrate('move');
    vibrate('check');
    expect(Haptics.impact).not.toHaveBeenCalled();
    expect(Haptics.notification).not.toHaveBeenCalled();
    native.mockReturnValue(true);
    vibrate('move');
    vibrate('capture');
    vibrate('check');
    expect(Haptics.impact).toHaveBeenNthCalledWith(1, { style: ImpactStyle.Light });
    expect(Haptics.impact).toHaveBeenNthCalledWith(2, { style: ImpactStyle.Medium });
    expect(Haptics.notification).toHaveBeenCalledWith({ type: NotificationType.Warning });
  } finally {
    native.mockRestore();
  }
});

it('permite jugar sin Web Audio', () => {
  expect(() => playSound('castle')).not.toThrow();
});
