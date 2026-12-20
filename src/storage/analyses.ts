import type { Exercise } from '../teacher';
import { getDb, type StoredAnalysis } from './db';

export async function saveAnalysis(a: StoredAnalysis): Promise<void> {
  await (await getDb()).put('analyses', a);
}

export async function getAnalysis(gameId: string): Promise<StoredAnalysis | undefined> {
  return (await getDb()).get('analyses', gameId);
}

export async function listAnalyses(): Promise<StoredAnalysis[]> {
  return (await getDb()).getAll('analyses');
}

/**
 * Guarda los ejercicios de una partida SIN pisar el progreso de los que ya existían
 * (si reanalizas la partida, conservas tus repasos).
 */
export async function saveExercises(list: Exercise[]): Promise<number> {
  const db = await getDb();
  const tx = db.transaction('exercises', 'readwrite');
  let added = 0;
  for (const ex of list) {
    if (await tx.store.get(ex.id)) continue;
    await tx.store.put(ex);
    added++;
  }
  await tx.done;
  return added;
}

export async function updateExercise(ex: Exercise): Promise<void> {
  await (await getDb()).put('exercises', ex);
}

export async function listExercises(): Promise<Exercise[]> {
  return (await getDb()).getAllFromIndex('exercises', 'by-due');
}

export async function deleteExercise(id: string): Promise<void> {
  await (await getDb()).delete('exercises', id);
}

/** Al borrar una partida, borrar también su análisis y sus ejercicios. */
export async function deleteGameData(gameId: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['analyses', 'exercises'], 'readwrite');
  await tx.objectStore('analyses').delete(gameId);
  const ids = await tx.objectStore('exercises').index('by-game').getAllKeys(gameId);
  for (const id of ids) await tx.objectStore('exercises').delete(id);
  await tx.done;
}
