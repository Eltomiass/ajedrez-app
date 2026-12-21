import { useRef, useState } from 'react';
import { BlindfoldPage } from './BlindfoldPage';
import { AppearancePage } from './AppearancePage';
import { ExercisesPage } from './ExercisesPage';
import { GamePage } from './GamePage';
import { GamesPage } from './GamesPage';
import { ImportPage } from './ImportPage';
import { ReviewPage } from './ReviewPage';
import { StatsPage } from './StatsPage';
import { HomeContext } from './Logo';
import { TrainingHub } from './training/TrainingHub';
import './training.css';

type View = 'blindfold' | 'training' | 'game' | 'games' | 'appearance' | 'import' | 'exercises' | 'stats'
  | { name: 'review'; gameId: string; initialPly?: number };

export function App() {
  const [view, setView] = useState<View>('game');
  const origin = useRef<{ x: number; y: number } | null>(null);
  const showBlindfold = () => setView('blindfold');
  const showGame = () => setView('game');
  const showGames = () => setView('games');
  const review = (gameId: string, initialPly?: number) => setView({ name: 'review', gameId, initialPly });
  const links = <>
    <button onClick={() => setView('exercises')}>Entrenar errores</button>
    <button onClick={() => setView('stats')}>Mis errores</button>
  </>;

  function renderPage() {
    if (view === 'blindfold') return null;
    if (view === 'training') return <TrainingHub onBack={showGame} onReviewGame={review} />;
    if (view === 'exercises') return <ExercisesPage onBack={showGames} onReview={review} />;
    if (view === 'stats') return <StatsPage onBack={showGames} />;
    if (view === 'import') return <ImportPage onBack={showGames} />;
    if (typeof view === 'object') return <ReviewPage {...view} onBack={showGames} onPlay={showGame} />;
    if (view === 'games') return <GamesPage links={links} onBack={showGame} onOpen={showGame}
      onShowImport={() => setView('import')} onReview={review} />;
    return <>
      <div hidden={view !== 'game'}>
        <GamePage onReview={review} onShowGames={showGames} onShowAppearance={() => setView('appearance')}
          links={<>{links}<button className="blind-link" onClick={showBlindfold}>A ciegas 🎧</button>
            <button className="training-link" onClick={() => setView('training')}>Entrenamiento 🏴‍☠️</button></>} />
      </div>
      {view === 'appearance' && <AppearancePage onBack={showGame} />}
    </>;
  }

  return <HomeContext value={showGame}><div onTouchStart={event => {
    const touch = event.touches[0];
    origin.current = event.touches.length === 1 && !(event.target as Element).closest(
      '[role="group"][aria-label="Tablero de ajedrez"],input,textarea,select,dialog,.study-board'
    ) ? { x: touch.clientX, y: touch.clientY } : null;
  }} onTouchCancel={() => { origin.current = null; }} onTouchEnd={event => {
    const start = origin.current;
    origin.current = null;
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.x;
    if (Math.abs(dx) <= Math.max(80, 1.5 * Math.abs(end.clientY - start.y))) return;
    if (view === 'game' && dx < 0) showBlindfold();
    if (view === 'blindfold' && dx > 0) showGame();
  }}>
    {renderPage()}
    <div hidden={view !== 'blindfold'}>
      <BlindfoldPage active={view === 'blindfold'} onBack={showGame} />
    </div>
  </div></HomeContext>;
}
