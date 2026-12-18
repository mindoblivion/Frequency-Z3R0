import { useGame } from "@/game/store";
import { ZONES } from "@/game/world";
import Interactables from "./Interactables";
import GroundPlane from "./GroundPlane";
import { Shack, WaterTower, Antenna } from "./Buildings";
import { Wagon, Shrine, RuinWall, Wreck } from "./Rigs";
import { Rock, Cactus, Crate, Barrel, Campfire } from "./Scatter";
import { Dam, CrackedHighway, Bunker } from "./Landmarks";
import CampDressing from "./CampDressing";
import CampLifeSigns from "./CampLifeSigns";
import DryGulchDressing from "./DryGulchDressing";
import DryGulchLifeSigns from "./DryGulchLifeSigns";
import WastesDressing from "./WastesDressing";
import QuietStretchDressing from "./QuietStretchDressing";

const PROPS = {
  dam: Dam,
  highway: CrackedHighway,
  bunker: Bunker,
  shack: Shack,
  tower: WaterTower,
  antenna: Antenna,
  wagon: Wagon,
  shrine: Shrine,
  ruinWall: RuinWall,
  wreck: Wreck,
  rock: Rock,
  cactus: Cactus,
  crate: Crate,
  barrel: Barrel,
  campfire: Campfire,
};

export default function ZoneScene() {
  const { zone, combat } = useGame();
  const z = ZONES[zone];
  return (
    <group>
      {/* keep the zone ground during combat so the arena clearing sits inside
          the zone terrain (grounded, fog-faded edges) instead of a void */}
      <GroundPlane bounds={z.bounds} color={z.groundColor} />
      {/* hide overworld props/interactables during combat for clean sightlines —
          the CombatArena provides its own perimeter dressing */}
      {!combat && z.props.map((p, i) => {
        const PropComponent = PROPS[p.kind];
        if (!PropComponent) return null;
        return (
          <group key={i} position={[p.x, 0, p.z]} rotation-y={p.rot || 0} scale={p.scale || 1}>
            <PropComponent />
          </group>
        );
      })}
      {!combat && <Interactables items={z.interactables} />}
      {!combat && zone === "reservoir" && <CampDressing />}
      {!combat && zone === "reservoir" && <CampLifeSigns />}
      {!combat && zone === "dryGulch" && <DryGulchDressing />}
      {!combat && zone === "dryGulch" && <DryGulchLifeSigns />}
      {!combat && zone === "overworld" && <WastesDressing />}
      {!combat && zone === "quietStretch" && <QuietStretchDressing />}
    </group>
  );
}