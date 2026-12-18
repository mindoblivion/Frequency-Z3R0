import { Canvas } from "@react-three/fiber";
import "@/game/r3fCompat"; // neutralize dev-preview JSX annotations for R3F
import Player from "./Player";
import PartyField from "./PartyField";
import ZoneScene from "./ZoneScene";
import OverworldEntrances from "./OverworldEntrances";
import FlagBeacons from "./FlagBeacons";
import FlagSystem from "./FlagSystem";
import PerkPickups from "./PerkPickups";
import EquipmentPickups from "./EquipmentPickups";
import ItemPickups from "./ItemPickups";
import Raider from "./Raider";
import Sentry from "./Sentry";
import Mutant from "./Mutant";
import Warden from "./Warden";
import InteractionSystem from "./InteractionSystem";
import CombatSystem from "./CombatSystem";
import AmbushSystem from "./AmbushSystem";
import ScannerSystem from "./ScannerSystem";
import OverworldTravelSystem from "./OverworldTravelSystem";
import TutorialSystem from "./TutorialSystem";
import MapExplorationSystem from "./MapExplorationSystem";
import CombatCamera from "./CombatCamera";
import BattleTransition from "./BattleTransition";
import CombatArena from "./CombatArena";
import TargetTelegraph from "./TargetTelegraph";
import CombatImpactFx from "./CombatImpactFx";
import StanceFx from "./flow/StanceFx";
import OverchargeFx from "./flow/OverchargeFx";
import MarksFx from "./flow/MarksFx";
import ForetellFx from "./flow/ForetellFx";
import BattleConclusion from "./BattleConclusion";
import DayNightCycle from "./DayNightCycle";
import EnvVfx from "./EnvVfx";
import QAMovementDebug from "./QAMovementDebug";

export default function GameCanvas() {
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ fov: 72, near: 0.1, far: 260, position: [0, 1.7, 34] }} gl={{ antialias: true }}>
      <color attach="background" args={["#c4a070"]} />
      <fog attach="fog" args={["#c4a070", 26, 112]} />
      <DayNightCycle />
      <EnvVfx />
      <Player />
      <PartyField />
      <ZoneScene />
      <OverworldEntrances />
      <FlagBeacons />
      <PerkPickups />
      <EquipmentPickups />
      <ItemPickups />
      <Raider />
      <Sentry />
      <Mutant />
      <Warden />
      <InteractionSystem />
      <CombatSystem />
      <AmbushSystem />
      <ScannerSystem />
      <OverworldTravelSystem />
      <FlagSystem />
      <TutorialSystem />
      <MapExplorationSystem />
      <CombatCamera />
      <BattleTransition />
      <CombatArena />
      <TargetTelegraph />
      <CombatImpactFx />
      <StanceFx />
      <OverchargeFx />
      <MarksFx />
      <ForetellFx />
      <BattleConclusion />
      <QAMovementDebug />
    </Canvas>
  );
}