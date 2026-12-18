// ═══════════════════════════════════════════════════════════════════
// WRIST UNIT INTERFACE — exploration HUD
// ═══════════════════════════════════════════════════════════════════
//
// The exploration HUD is one unified Wrist Unit — the cyborg's diegetic
// wrist-mounted interface. Its visual sophistication evolves through five
// tiers (Mk I–V) as the cyborg installs upgrades. Component POSITIONS,
// FUNCTIONALITY, STATE, and GAMEPLAY LOGIC are stable across all tiers;
// only TEXTURES, BORDERS, TYPOGRAPHY, EFFECTS, ANIMATIONS, MATERIALS, and
// VISUAL SOPHISTICATION change.
//
// The current tier lives in the game store (state.uiTier) and is persisted
// in save data. Components consume visual tokens via useUITheme() (see
// uiTheme.js). The tier system is defined in src/game/uiTiers.js.
//
// ── PERMANENT LAYOUT FOUNDATION ─────────────────────────────────────
//   top-left      — compact vitals (HP/Hunger/Rad)     [VitalsPanel]
//   top-center    — subtle compass + zone header        [WorldPanel]
//   top-right     — Map + Menu icon buttons              [MapChip, PauseMenu]
//   bottom-left   — joystick (touch)                     [VirtualJoystick]
//   bottom-center — contextual Interact/Strike (touch)   [TouchControls]
//   bottom-right  — Journal chip                          [JournalChip]
//   floating      — tutorial notifications, prompts,     [TutorialHUD, Overlays]
//                   message toasts, crosshair
//   overlays      — Pack/Party/Factions (in Menu), Map,   [MenuOverlay, MapPanel]
//                   Progression, Camp, Dialogue, Settings
//
// Heavy overlays are lazy-loaded. Exploration-only clusters are suppressed
// during combat so the combat HUD owns the screen.
import { lazy, Suspense } from "react";
import { useGameSelector } from "@/game/store";
import { IS_TOUCH } from "@/game/input";
import { useUITheme } from "./uiTheme";
import { tokensToCssVars } from "@/game/uiTiers";
import VitalsPanel from "./VitalsPanel";
import WorldPanel from "./WorldPanel";
import LockOverlay from "./LockOverlay";
import CombatResult from "./CombatResult";
import CombatHUD from "./CombatHUD";
import EncounterFlash from "./EncounterFlash";
import TutorialHUD from "./TutorialHUD";
import MapChip from "./MapChip";
import FlagMenu from "./FlagMenu";
import CampOverlay from "./CampOverlay";
import MapToast from "./MapToast";
import MapDiscoverySystem from "./MapDiscoverySystem";
import SignalGlitchSystem from "./SignalGlitchSystem";
import DialoguePanel from "./DialoguePanel";
import EndingPanel from "./EndingPanel";
import WristUnitHUD from "./WristUnitHUD";
import VirtualJoystick from "./VirtualJoystick";
import TouchControls from "./TouchControls";
import PauseMenu from "./PauseMenu";
import JournalChip from "./JournalChip";
import WristUnitChip from "./WristUnitChip";
import FlaskChip from "./FlaskChip";
import SettingsOverlay from "./SettingsOverlay";
import SettingsEffects from "./SettingsEffects";
import AmbientAudioLayer from "./AmbientAudioLayer";
import MusicLayer from "./MusicLayer";
import DevEncounterHarness from "./DevEncounterHarness";
import ImpactVignette from "./ImpactVignette";
import StrikeFx from "./StrikeFx";
import ThreatReadout from "./ThreatReadout";
import ScannerReadout from "./ScannerReadout";
import NavOverlay from "./NavOverlay";
import CommChip from "./CommChip";
import BattleFadeOverlay from "./BattleFadeOverlay";
import { Crosshair, InteractionPrompt, MessageToast } from "./Overlays";
import { useSettings } from "@/game/settings";

const MapPanel = lazy(() => import("./MapPanel"));
const ProgressionScreen = lazy(() => import("./ProgressionScreen"));
const WristUnitScreen = lazy(() => import("./WristUnitScreen"));

export default function HUD() {
  const settings = useSettings();
  const zoom = settings.display.uiScale / 100;
  const combat = useGameSelector((s) => !!s.combat);
  const { tokens } = useUITheme();
  return (
    <>
    <div
      className="absolute inset-0 pointer-events-none select-none"
      style={{
        zoom,
        ...tokensToCssVars(tokens),
      }}
    >
      {/* exploration-only clusters — suppressed during combat */}
      {!combat && <VitalsPanel />}
      {!combat && <WorldPanel />}
      {/* top-right: Map + Menu only (compact icon buttons, side by side) */}
      <div
        className="absolute flex flex-row items-center gap-1.5 pointer-events-auto"
        style={{ top: "calc(0.5rem + env(safe-area-inset-top))", right: "calc(0.5rem + env(safe-area-inset-right))" }}
      >
        {!combat && <MapChip />}
        {!combat && <PauseMenu />}
      </div>
      {!combat && <Crosshair />}
      {!combat && <ThreatReadout />}
      {!combat && <ScannerReadout />}
      {!combat && <NavOverlay />}
      {!combat && <CommChip />}
      {!combat && !IS_TOUCH && <InteractionPrompt />}
      <MessageToast />
      <CombatHUD />
      <EncounterFlash />
      <TutorialHUD />
      <MapToast />
      <MapDiscoverySystem />
      <SignalGlitchSystem />
      <Suspense fallback={null}><MapPanel /></Suspense>
      <FlagMenu />
      <Suspense fallback={null}><ProgressionScreen /></Suspense>
      <Suspense fallback={null}><WristUnitScreen /></Suspense>
      <CampOverlay />
      {!combat && <WristUnitHUD />}
      {!combat && <VirtualJoystick />}
      {!combat && <TouchControls />}
      {!combat && <JournalChip />}
      {!combat && <WristUnitChip />}
      {!combat && <FlaskChip />}
      <DialoguePanel />
      <LockOverlay />
      <CombatResult />
      <EndingPanel />
      <SettingsOverlay />
      <DevEncounterHarness />
    </div>
    <SettingsEffects />
    <AmbientAudioLayer />
    <MusicLayer />
    <ImpactVignette />
    <StrikeFx />
    <BattleFadeOverlay />
    </>
  );
}