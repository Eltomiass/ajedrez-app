import { useState } from 'react';
import { GamePage } from './GamePage';
import { GamesPage } from './GamesPage';

type View = 'game' | 'games';

export function App() {
  const [view, setView] = useState<View>('game');
  const showGame = () => setView('game');
  return view === 'games'
    ? <GamesPage onBack={showGame} onOpen={showGame} />
    : <GamePage onShowGames={() => setView('games')} />;
}
