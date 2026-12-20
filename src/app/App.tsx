import { useState } from 'react';
import { AppearancePage } from './AppearancePage';
import { GamePage } from './GamePage';
import { GamesPage } from './GamesPage';

type View = 'game' | 'games' | 'appearance';

export function App() {
  const [view, setView] = useState<View>('game');
  const showGame = () => setView('game');
  if (view === 'games') return <GamesPage onBack={showGame} onOpen={showGame} />;
  return (
    <>
      {/* La partida queda montada (oculta) mientras se edita la apariencia: no pierde selección ni giro. */}
      <div hidden={view === 'appearance'}>
        <GamePage onShowGames={() => setView('games')} onShowAppearance={() => setView('appearance')} />
      </div>
      {view === 'appearance' && <AppearancePage onBack={showGame} />}
    </>
  );
}
