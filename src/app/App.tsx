import { useState } from 'react';
import { AppearancePage } from './AppearancePage';
import { ExercisesPage } from './ExercisesPage';
import { GamePage } from './GamePage';
import { GamesPage } from './GamesPage';
import { ImportPage } from './ImportPage';
import { ReviewPage } from './ReviewPage';
import { StatsPage } from './StatsPage';
import { HomeContext } from './Logo';
import './training.css';

type View = 'game' | 'games' | 'appearance' | 'import' | 'exercises' | 'stats'
  | { name: 'review'; gameId: string; initialPly?: number };

export function App() {
  const [view, setView] = useState<View>('game');
  const showGame = () => setView('game');
  const showGames = () => setView('games');
  const review = (gameId: string, initialPly?: number) => setView({ name: 'review', gameId, initialPly });
  const links = <>
    <button onClick={() => setView('exercises')}>Entrena con tus errores</button>
    <button onClick={() => setView('stats')}>Mis errores</button>
  </>;

  function renderPage() {
    if (view === 'exercises') return <ExercisesPage onBack={showGames} onReview={review} />;
    if (view === 'stats') return <StatsPage onBack={showGames} />;
    if (view === 'import') return <ImportPage onBack={showGames} />;
    if (typeof view === 'object') return <ReviewPage {...view} onBack={showGames} />;
    if (view === 'games') return <GamesPage links={links} onBack={showGame} onOpen={showGame}
      onShowImport={() => setView('import')} onReview={review} />;
    return <>
      <div hidden={view === 'appearance'}>
        <GamePage links={links} onReview={review} onShowGames={showGames} onShowAppearance={() => setView('appearance')} />
      </div>
      {view === 'appearance' && <AppearancePage onBack={showGame} />}
    </>;
  }

  return <HomeContext value={showGame}>{renderPage()}</HomeContext>;
}
