import { useState, type ChangeEvent } from 'react';
import { Board } from '../board/Board';
import { pieceLabel, renderPiece } from '../board/pieces';
import { ChessGame, type Color, type PieceType } from '../game';
import {
  ALLOWED_IMAGE_TYPES, BOARD_THEMES, PIECE_KEYS, checkPieceFile, guessPieceKey,
  missingPieces, readAsDataUrl, resolveBoardColors, useTheme, type BoardColors, type PieceKey,
} from '../themes';
import { preserveAlpha } from '../themes/colorUtils';
import { Logo } from './Logo';
import './appearance.css';

const preview = new ChessGame('rnbqkbnr/ppp1pppp/8/1B1p4/4P3/8/PPPP1PPP/RNBQK1NR b KQkq - 1 2');
const { board, checkSquare } = preview.snapshot();
const targets = preview.legalTargets('b8');
const labels: Record<keyof BoardColors, string> = {
  lightSquare: 'Casilla clara', darkSquare: 'Casilla oscura', highlight: 'Resaltado',
  legalDot: 'Destinos', check: 'Jaque',
};

function BoardOptions() {
  const { appearance, updateAppearance } = useTheme();
  const colors = resolveBoardColors(appearance);
  const custom = appearance.customColors ?? colors;
  const themes = [...BOARD_THEMES, { id: 'custom', name: 'Personalizado', colors: custom }];
  return (
    <section>
      <h2>Temas de tablero</h2>
      <div className="choices">
        {themes.map(theme => (
          <button key={theme.id} aria-pressed={appearance.boardThemeId === theme.id}
            onClick={() => updateAppearance({
              boardThemeId: theme.id,
              customColors: theme.id === 'custom' ? custom : appearance.customColors,
            })}>
            <span className="swatch" style={{
              background: `conic-gradient(${theme.colors.lightSquare} 25%, ${theme.colors.darkSquare} 0 50%,
                ${theme.colors.lightSquare} 0 75%, ${theme.colors.darkSquare} 0) 0 0 / 32px 32px`,
            }} />
            {theme.name}
          </button>
        ))}
      </div>
      {appearance.boardThemeId === 'custom' && <div className="colors">
        {(Object.keys(labels) as (keyof BoardColors)[]).map(key => (
          <label key={key}>
            <input type="color" value={colors[key].slice(0, 7)} onChange={event => {
              const rgb = event.target.value;
              const value = key === 'highlight' || key === 'legalDot' ? preserveAlpha(rgb, colors[key]) : rgb;
              updateAppearance({ boardThemeId: 'custom', customColors: { ...colors, [key]: value } });
            }} />
            {labels[key]}
          </label>
        ))}
      </div>}
    </section>
  );
}

function PieceOptions() {
  const { pieceSets, activePieceSet, updateAppearance, deleteCustomPieceSet } = useTheme();
  const [error, setError] = useState('');
  return (
    <section>
      <h2>Juegos de piezas</h2>
      <div className="choices">
        {pieceSets.map(set => (
          <div key={set.id}>
            <button aria-pressed={activePieceSet.id === set.id}
              onClick={() => updateAppearance({ pieceSetId: set.id })}>
              <span className="samples">
                {(['w', 'b'] as const).flatMap(color => (['k', 'n'] as const).map(type =>
                  <span className="piece-sample" key={color + type}>{renderPiece({ color, type }, set)}</span>
                ))}
              </span>
              {set.name}
            </button>
            {set.kind === 'images' && set.custom &&
              <button className="remove" aria-label={'Borrar ' + set.name} onClick={async () => {
                if (!window.confirm(`¿Borrar «${set.name}»? No se puede deshacer.`)) return;
                setError('');
                try { await deleteCustomPieceSet(set.id); }
                catch { setError('No se pudo borrar el juego.'); }
              }}>Borrar</button>}
          </div>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

const accept = ALLOWED_IMAGE_TYPES.join(',');
type Images = Partial<Record<PieceKey, string>>;

function PieceUpload() {
  const { addCustomPieceSet, updateAppearance } = useTheme();
  const [images, setImages] = useState<Images>({});
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const remaining = missingPieces(images).length;

  async function assign(event: ChangeEvent<HTMLInputElement>, slot?: PieceKey) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    setBusy(true);
    const errors: string[] = [];
    const batch: Images = {};
    for (const file of files) {
      const check = checkPieceFile(file);
      const key = slot ?? guessPieceKey(file.name);
      if (!check.ok) errors.push(check.error);
      else if (!key) errors.push(`Elige una casilla para «${file.name}» y vuelve a seleccionarlo.`);
      else if (batch[key]) errors.push(`Se omitió «${file.name}» porque se repite ${key}.`);
      else {
        try {
          const url = await readAsDataUrl(file);
          const image = new Image();
          image.src = url;
          await image.decode();
          batch[key] = url;
        } catch {
          errors.push(`No se pudo abrir «${file.name}».`);
        }
      }
    }
    setImages(previous => ({ ...previous, ...batch }));
    setMessage(errors.join(' '));
    setBusy(false);
  }

  async function save() {
    if (remaining || busy) return;
    setBusy(true);
    try {
      const set = await addCustomPieceSet(name, images as Record<PieceKey, string>);
      updateAppearance({ pieceSetId: set.id });
      setImages({});
      setName('');
      setMessage(`«${set.name}» se guardó y está activo.`);
    } catch {
      setMessage('No se pudo guardar el juego. Comprueba el espacio disponible.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>Subir mis piezas</h2>
      <p>Usa nombres como wK.svg, bQ.png o «rey blanco.svg» para asignar las piezas automáticamente.</p>
      <label>SVG, PNG o WebP · hasta 300 KB por pieza
        <input type="file" multiple accept={accept} disabled={busy} onChange={event => assign(event)} />
      </label>
      <div className="slots">
        {PIECE_KEYS.map(key => {
          const label = pieceLabel({ color: key[0] as Color, type: key[1].toLowerCase() as PieceType });
          return (
            <label key={key} title={label}>
              {images[key] ? <img src={images[key]} alt="" draggable={false} /> : <span>+</span>}
              {key}
              <input type="file" accept={accept} disabled={busy}
                aria-label={(images[key] ? 'Cambiar ' : 'Elegir ') + label}
                onChange={event => assign(event, key)} />
            </label>
          );
        })}
      </div>
      <p role="status">{12 - remaining} de 12 piezas. {busy ? 'Procesando…' : message}</p>
      <label>Nombre del juego
        <input type="text" placeholder="Mis piezas" value={name} disabled={busy}
          onChange={event => setName(event.target.value)} />
      </label>
      <button className="save" disabled={busy || remaining > 0} onClick={save}>Guardar juego</button>
    </section>
  );
}

export function AppearancePage({ onBack }: { onBack: () => void }) {
  const { appearance, updateAppearance } = useTheme();
  return (
    <main className="game appearance">
      <header>
        <Logo />
        <h1>Apariencia</h1>
        <button onClick={onBack}>Volver al tablero</button>
      </header>
      <div className="preview">
        <div role="img" aria-label="Vista previa del tablero con jaque y destinos del caballo">
          <div inert>
            <Board board={board} orientation="w" selected="b8" legalTargets={targets}
              lastMove={{ from: 'f1', to: 'b5' }} checkSquare={checkSquare}
              onSquareClick={() => {}} onMove={() => {}} />
          </div>
        </div>
        <label>
          <input type="checkbox" role="switch" checked={appearance.showCoordinates}
            onChange={event => updateAppearance({ showCoordinates: event.target.checked })} />
          Mostrar coordenadas
        </label>
      </div>
      <div className="settings">
        <section>
          <h2>Fondo de la app</h2>
          <div className="choices">
            {(['default', 'oled'] as const).map(value =>
              <button key={value} aria-pressed={appearance.appBackground === value}
                onClick={() => updateAppearance({ appBackground: value })}>
                {value === 'oled' ? 'Negro OLED' : 'Normal'}
              </button>)}
          </div>
        </section>
        <section>
          <h2>Durante la partida</h2>
          {([
            ['blunderAlerts', 'Avisarme antes de un error (¿Estás seguro?)'],
            ['chatter', 'Rivales parlanchines'],
            ['sounds', 'Sonidos'],
            ['vibration', 'Vibración'],
          ] as const).map(([key, label]) =>
            <label key={key} className="game-switch">
              <input type="checkbox" role="switch" checked={appearance[key]}
                onChange={event => updateAppearance({ [key]: event.target.checked })} />
              {label}
            </label>)}
        </section>
        <BoardOptions />
        <PieceOptions />
        <PieceUpload />
      </div>
    </main>
  );
}
