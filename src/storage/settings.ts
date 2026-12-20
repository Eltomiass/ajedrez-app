import { getDb } from './db';

/**
 * Ajustes simples clave → valor. Claves conocidas (agregar aquí las nuevas):
 * - 'currentGameId': id de la partida abierta, para retomarla al recargar.
 * - (fase 2) 'theme', 'pieceSet'…
 */
export type SettingKey = 'currentGameId' | (string & {});

export async function getSetting<T>(key: SettingKey): Promise<T | undefined> {
  return (await (await getDb()).get('settings', key)) as T | undefined;
}

export async function setSetting<T>(key: SettingKey, value: T): Promise<void> {
  await (await getDb()).put('settings', value, key);
}

export async function deleteSetting(key: SettingKey): Promise<void> {
  await (await getDb()).delete('settings', key);
}
