import {
  AutoStandLandmark,
  ChaiTapriLandmark,
  CollegeGateLandmark,
  CornerShopLandmark,
  HomeLandmark,
  HospitalLandmark,
  RailCrossingCabin,
} from './Landmarks';
import {
  NpcArt,
  PedestrianSprite,
  PlayerSprite,
  PropArt,
  VehicleSprite,
} from './Sprites';

function Card({
  label,
  viewBox,
  children,
}: {
  label: string;
  viewBox: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border-2 border-ink bg-white p-3 shadow-[3px_3px_0_#222831] flex flex-col items-center">
      <svg viewBox={viewBox} className="w-full h-36 overflow-visible">
        {children}
      </svg>
      <p className="mt-2 text-xs font-extrabold uppercase tracking-wider text-ink text-center">
        {label}
      </p>
    </div>
  );
}

export function AssetGallery() {
  return (
    <main className="min-h-screen bg-[#F6F7F8] text-ink p-6">
      <header className="max-w-6xl mx-auto flex items-center justify-between border-b-2 border-dashed border-ink/30 pb-4 mb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brick">
            Reach If You Can · 2.5D Isometric Asset Sheet
          </p>
          <h1 className="text-4xl font-extrabold">Every Inline SVG Asset</h1>
          <p className="text-xs text-ink/70 mt-1">
            Palette: #FFFFFF · #F6F7F8 · #ECEFF1 · #F4B400 · #1F7A4D · #B5472F · #222831 — zero image files, zero external deps
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/"
            className="rounded-xl border-2 border-ink bg-auto-green px-4 py-2 text-sm font-bold text-white shadow-[3px_3px_0_#222831]"
          >
            Open 2.5D Game
          </a>
          <a
            href="?classic=1"
            className="rounded-xl border-2 border-ink bg-white px-4 py-2 text-sm font-bold text-ink shadow-[3px_3px_0_#222831]"
          >
            Classic UI
          </a>
        </div>
      </header>

      <div className="max-w-6xl mx-auto space-y-8">
        {/* 1. Characters */}
        <section>
          <h2 className="text-2xl font-extrabold mb-3">1. Characters &amp; Pedestrians</h2>
          <div className="grid grid-cols-4 gap-4">
            <Card label="Player (Idle Right)" viewBox="-45 -68 90 80">
              <PlayerSprite />
            </Card>
            <Card label="Player (Walking)" viewBox="-45 -68 90 80">
              <PlayerSprite walking />
            </Card>
            <Card label="Player (Facing Left)" viewBox="-45 -68 90 80">
              <PlayerSprite facing={-1} />
            </Card>
            <Card label="Raju (Auto Driver)" viewBox="-45 -68 90 80">
              <ellipse rx="11" ry="5.5" fill="#C2CBD3" opacity="0.8" />
              <NpcArt id="raju" />
            </Card>
            <Card label="Rohan (Friend)" viewBox="-45 -68 90 80">
              <ellipse rx="11" ry="5.5" fill="#C2CBD3" opacity="0.8" />
              <NpcArt id="rohan" />
            </Card>
            <Card label="Sharma ji (Chai)" viewBox="-45 -68 90 80">
              <ellipse rx="11" ry="5.5" fill="#C2CBD3" opacity="0.8" />
              <NpcArt id="sharma" />
            </Card>
            <Card label="Kaka (Civil Hospital)" viewBox="-45 -68 90 80">
              <ellipse rx="11" ry="5.5" fill="#C2CBD3" opacity="0.8" />
              <NpcArt id="kaka" />
            </Card>
            <Card label="Guard Yadav" viewBox="-45 -68 90 80">
              <ellipse rx="11" ry="5.5" fill="#C2CBD3" opacity="0.8" />
              <NpcArt id="yadav" />
            </Card>
            <Card label="Pedestrian 1" viewBox="-40 -52 80 62">
              <PedestrianSprite variant={1} />
            </Card>
            <Card label="Pedestrian 2" viewBox="-40 -52 80 62">
              <PedestrianSprite variant={2} />
            </Card>
          </div>
        </section>

        {/* 2. Landmarks */}
        <section>
          <h2 className="text-2xl font-extrabold mb-3">2. All 7 Landmark Buildings</h2>
          <div className="grid grid-cols-3 gap-4">
            <Card label="1. Home" viewBox="-90 -106 180 160">
              <HomeLandmark standalone />
            </Card>
            <Card label="2. Auto Stand & Bus Stop" viewBox="-92 -70 200 130">
              <AutoStandLandmark standalone />
            </Card>
            <Card label="3. Rail Crossing" viewBox="-95 -88 190 140">
              <RailCrossingCabin standalone />
            </Card>
            <Card label="4. Chai Tapri" viewBox="-72 -80 144 130">
              <ChaiTapriLandmark standalone />
            </Card>
            <Card label="5. Hospital Turn" viewBox="-85 -100 175 162">
              <HospitalLandmark standalone />
            </Card>
            <Card label="6. Corner Shop" viewBox="-75 -92 150 145">
              <CornerShopLandmark standalone />
            </Card>
            <Card label="7. College Gate" viewBox="-100 -116 205 148">
              <CollegeGateLandmark standalone />
            </Card>
          </div>
        </section>

        {/* 3. Vehicles */}
        <section>
          <h2 className="text-2xl font-extrabold mb-3">3. Vehicles</h2>
          <div className="grid grid-cols-4 gap-4">
            <Card label="City Bus" viewBox="-50 -48 100 60">
              <VehicleSprite kind="bus" />
            </Card>
            <Card label="Auto Rickshaw (Facing Right)" viewBox="-35 -48 70 58">
              <VehicleSprite kind="own" />
            </Card>
            <Card label="Auto Rickshaw (Facing Left)" viewBox="-35 -48 70 58">
              <VehicleSprite kind="own" facing={-1} />
            </Card>
            <Card label="Rohan's Bike" viewBox="-36 -48 72 60">
              <VehicleSprite kind="bike" />
            </Card>
            <Card label="Walk (Student)" viewBox="-36 -60 72 72">
              <VehicleSprite kind="walk" />
            </Card>
          </div>
        </section>

        {/* 4. Street Props */}
        <section>
          <h2 className="text-2xl font-extrabold mb-3">4. Street Props &amp; Blockers</h2>
          <div className="grid grid-cols-5 gap-4">
            <Card label="Neem Tree" viewBox="-42 -74 84 88">
              <PropArt kind="neem_tree" />
            </Card>
            <Card label="Small Tree" viewBox="-36 -64 72 78">
              <PropArt kind="small_tree" />
            </Card>
            <Card label="Utility Pole" viewBox="-32 -88 64 100">
              <PropArt kind="pole" />
            </Card>
            <Card label="Street Lamp" viewBox="-30 -68 60 80">
              <PropArt kind="street_lamp" />
            </Card>
            <Card label="Scooter (Yellow)" viewBox="-26 -46 52 56">
              <PropArt kind="scooter" color="#F4B400" />
            </Card>
            <Card label="Scooter (Green)" viewBox="-26 -46 52 56">
              <PropArt kind="scooter" color="#1F7A4D" />
            </Card>
            <Card label="Resting Cow" viewBox="-32 -36 64 48">
              <PropArt kind="cow_resting" />
            </Card>
            <Card label="Standing Cow" viewBox="-32 -42 64 54">
              <PropArt kind="cow_standing" />
            </Card>
            <Card label="Plastic Stools" viewBox="-32 -28 64 42">
              <PropArt kind="stools" />
            </Card>
            <Card label="Chai Kettle" viewBox="-28 -40 56 50">
              <PropArt kind="kettle_table" />
            </Card>
            <Card label="Wooden Bench" viewBox="-28 -32 56 42">
              <PropArt kind="bench" />
            </Card>
            <Card label="Oranges & Bag" viewBox="-24 -20 48 30">
              <PropArt kind="oranges" />
            </Card>
            <Card label="Traffic Cones" viewBox="-32 -28 64 40">
              <PropArt kind="cones" />
            </Card>
            <Card label="Signal Lamp" viewBox="-28 -62 56 72">
              <PropArt kind="signal_lamp" />
            </Card>
            <Card label="Rail Gate" viewBox="-16 -38 78 52">
              <PropArt kind="barrier_north" />
            </Card>
          </div>
        </section>
      </div>
    </main>
  );
}

