import { useGameStore } from './store/gameStore';
import { Ending } from './ui/Ending';
import { Game } from './ui/Game';
import { Pack } from './ui/Pack';
import { Phone } from './ui/Phone';
import { Title } from './ui/Title';
import { WorldGame } from './ui/world/WorldGame';

function isClassicMode(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('classic') === '1';
}

export default function App() {
  const phase = useGameStore((s) => s.state.phase);
  const classic = isClassicMode();

  return (
    <>
      {phase === 'title' && <Title />}
      {phase === 'pack' && <Pack />}
      {phase === 'ending' && <Ending />}
      {phase !== 'title' && phase !== 'pack' && phase !== 'ending' && (
        classic ? <Game /> : <WorldGame />
      )}
      <Phone />
    </>
  );
}
