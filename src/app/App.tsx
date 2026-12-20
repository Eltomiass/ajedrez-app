import { useState } from 'react';
import { AppearancePage } from './AppearancePage';
import { GamePage } from './GamePage';
import { GamesPage } from './GamesPage';
import { ImportPage } from './ImportPage';
import { ReviewPage } from './ReviewPage';

type View = 'game' | 'games' | 'appearance' | 'import' | { name: 'review'; gameId: string };

export function App() {
  const [view, setView] = useState<View>('game');
  const showGame = () => setView('game');
  const showGames = () => setView('games');
  if (view === 'import') return <ImportPage onBack={showGames} />;
  if (typeof view === 'object') return <ReviewPage gameId={view.gameId} onBack={showGames} />;
  if (view === 'games') return <GamesPage onBack={showGame} onOpen={showGame}
    onShowImport={() => setView('import')} onReview={gameId => setView({ name: 'review', gameId })} />;
  return (
    <>
      {/* La partida queda montada (oculta) mientras se edita la apariencia: no pierde selección ni giro. */}
      <div hidden={view === 'appearance'}>
        <GamePage onShowGames={showGames} onShowAppearance={() => setView('appearance')} />
      </div>
      {view === 'appearance' && <AppearancePage onBack={showGame} />}
    </>
  );
}
