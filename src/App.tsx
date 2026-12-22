import { useGameStore } from './store/gameStore';
import { Ending } from './ui/Ending';
import { Game } from './ui/Game';
import { Pack } from './ui/Pack';
import { Phone } from './ui/Phone';
import { Title } from './ui/Title';

export default function App() {
  const phase = useGameStore((s) => s.state.phase);

  return (
    <>
      {phase === 'title' && <Title />}
      {phase === 'pack' && <Pack />}
      {phase === 'ending' && <Ending />}
      {phase !== 'title' && phase !== 'pack' && phase !== 'ending' && <Game />}
      <Phone />
    </>
  );
}
