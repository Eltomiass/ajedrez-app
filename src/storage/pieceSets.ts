import { getDb, type StoredPieceSet } from './db';

export async function savePieceSet(set: StoredPieceSet): Promise<void> {
  await (await getDb()).put('pieceSets', { ...set, images: { ...set.images } });
}

export async function listPieceSets(): Promise<StoredPieceSet[]> {
  const all = await (await getDb()).getAll('pieceSets');
  return all.sort((a, b) => a.createdAt - b.createdAt);
}

export async function deletePieceSet(id: string): Promise<void> {
  await (await getDb()).delete('pieceSets', id);
}
