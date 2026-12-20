import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { deletePieceSet, getSetting, listPieceSets, savePieceSet, setSetting, type StoredPieceSet } from '../storage';
import { applyBoardColors, DEFAULT_APPEARANCE, resolveBoardColors } from './boardThemes';
import { BUILTIN_PIECE_SETS } from './builtinPieceSets';
import { PIECE_KEYS, type Appearance, type PieceKey, type PieceSet } from './types';
import { newId } from '../util/id';

interface ThemeContextValue {
  appearance: Appearance;
  /** Cambia parte de la apariencia; se aplica al instante y se guarda en el dispositivo. */
  updateAppearance: (patch: Partial<Appearance>) => void;
  /** Todos los juegos disponibles: incluidos + subidos por el usuario. */
  pieceSets: PieceSet[];
  /** El juego de piezas activo (cae al primero si el elegido ya no existe). */
  activePieceSet: PieceSet;
  /** Guarda un juego subido (12 imágenes) y lo devuelve. Lanza Error si faltan piezas. */
  addCustomPieceSet: (name: string, images: Record<PieceKey, string>) => Promise<PieceSet>;
  deleteCustomPieceSet: (id: string) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function toPieceSet(stored: StoredPieceSet): PieceSet {
  return { id: stored.id, name: stored.name, kind: 'images', images: stored.images as Record<PieceKey, string>, custom: true };
}

/**
 * Carga la apariencia guardada y los juegos propios, aplica los colores como variables CSS
 * y ofrece todo por contexto. Envolver la app con <ThemeProvider>.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearance] = useState<Appearance>(() => ({
    ...DEFAULT_APPEARANCE,
    appBackground: document.documentElement.dataset.appTheme === 'oled' ? 'oled' : 'default',
  }));
  const [customSets, setCustomSets] = useState<PieceSet[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([getSetting<Appearance>('appearance'), listPieceSets()])
      .then(([saved, sets]) => {
        if (!active) return;
        setAppearance({ ...DEFAULT_APPEARANCE, ...saved });
        setCustomSets(sets.map(toPieceSet));
      })
      .catch((err) => console.error('No se pudo cargar la apariencia', err));
    return () => {
      active = false;
    };
  }, []);

  useLayoutEffect(() => {
    const background = appearance.appBackground ?? 'default';
    document.documentElement.dataset.appTheme = background;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',
      background === 'oled' ? '#000000' : '#1f2937');
    try {
      localStorage.setItem('appBackground', background);
    } catch {
      // La preferencia sigue guardándose en IndexedDB.
    }
  }, [appearance.appBackground]);

  // Aplicar colores cada vez que cambian.
  useEffect(() => {
    applyBoardColors(resolveBoardColors(appearance));
  }, [appearance]);

  const updateAppearance = useCallback((patch: Partial<Appearance>) => {
    setAppearance((prev) => {
      const next = { ...prev, ...patch };
      void setSetting('appearance', next);
      return next;
    });
  }, []);

  const addCustomPieceSet = useCallback(async (name: string, images: Record<PieceKey, string>) => {
    const missing = PIECE_KEYS.filter((k) => !images[k]);
    if (missing.length) throw new Error(`Faltan piezas: ${missing.join(', ')}`);
    const stored: StoredPieceSet = { id: `custom-${newId()}`, name: name.trim() || 'Mis piezas', createdAt: Date.now(), images };
    await savePieceSet(stored);
    const set = toPieceSet(stored);
    setCustomSets((prev) => [...prev, set]);
    return set;
  }, []);

  const deleteCustomPieceSet = useCallback(
    async (id: string) => {
      await deletePieceSet(id);
      setCustomSets((prev) => prev.filter((s) => s.id !== id));
      if (appearance.pieceSetId === id) updateAppearance({ pieceSetId: DEFAULT_APPEARANCE.pieceSetId });
    },
    [appearance.pieceSetId, updateAppearance],
  );

  const value = useMemo<ThemeContextValue>(() => {
    const pieceSets = [...BUILTIN_PIECE_SETS, ...customSets];
    const activePieceSet = pieceSets.find((s) => s.id === appearance.pieceSetId) ?? pieceSets[0];
    return { appearance, updateAppearance, pieceSets, activePieceSet, addCustomPieceSet, deleteCustomPieceSet };
  }, [appearance, customSets, updateAppearance, addCustomPieceSet, deleteCustomPieceSet]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme debe usarse dentro de <ThemeProvider>');
  return ctx;
}
