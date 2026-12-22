import { useGameStore } from './store/gameStore';
import { Ending } from './ui/Ending';
import { Game } from './ui/Game';
import { Pack } from './ui/Pack';
import { Phone } from './ui/Phone';
import { Title } from './ui/Title';
import { AssetGallery } from './ui/world/AssetGallery';
import { WorldGame } from './ui/world/WorldGame';

function getMode(): 'world' | 'classic' | 'assets' {
  if (typeof window === 'undefined') return 'world';
  const params = new URLSearchParams(window.location.search);
  if (params.get('assets') === '1') return 'assets';
  if (params.get('classic') === '1') return 'classic';
  return 'world';
}

export default function App() {
  const phase = useGameStore((s) => s.state.phase);
  const mode = getMode();

  if (mode === 'assets') {
    return <AssetGallery />;
  }

  return (
    <>
      {phase === 'title' && <Title />}
      {phase === 'pack' && <Pack />}
      {phase === 'ending' && <Ending />}
      {phase !== 'title' && phase !== 'pack' && phase !== 'ending' && (
        mode === 'classic' ? <Game /> : <WorldGame />
      )}
      <Phone />
    </>
  );
}
