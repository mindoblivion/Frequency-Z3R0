// Environmental Scanner system — detects nearby interactable/environmental
// points of interest when the Signal Amplifier module (long_range_scan
// capability) is installed. Scans the current zone's interactables and flags
// within scanner range and publishes the nearest one to the store. Without
// the capability, no scanning occurs and exploration behavior is unchanged.
import { useFrame } from "@react-three/fiber";
import { getState, actions } from "@/game/store";
import { hasCapability, CAPABILITIES } from "@/game/modules";
import { ZONES, FLAGS } from "@/game/world";
import { playerPosition } from "@/game/playerRef";

const SCAN_RADIUS = 18;
const SCAN_RADIUS2 = SCAN_RADIUS ** 2;

export default function ScannerSystem() {
  useFrame(() => {
    const state = getState();
    if (state.combat || state.encounter || state.dialogue || state.paused) {
      if (state.scannerTarget) actions.setScannerTarget(null);
      return;
    }
    if (!hasCapability(state.modules, CAPABILITIES.LONG_RANGE_SCAN)) {
      if (state.scannerTarget) actions.setScannerTarget(null);
      return;
    }
    const { x, z } = playerPosition.current;
    const zone = ZONES[state.zone];
    if (!zone) return;
    let nearest = null;
    let nearestDist2 = SCAN_RADIUS2;
    for (const it of zone.interactables) {
      const d2 = (x - it.x) ** 2 + (z - it.z) ** 2;
      if (d2 < nearestDist2) {
        nearest = { id: it.id, type: it.type, label: it.label, dist: Math.round(Math.sqrt(d2)) };
        nearestDist2 = d2;
      }
    }
    for (const f of FLAGS) {
      if (f.zone !== state.zone) continue;
      const d2 = (x - f.x) ** 2 + (z - f.z) ** 2;
      if (d2 < nearestDist2) {
        nearest = { id: f.id, type: "flag", label: f.label, dist: Math.round(Math.sqrt(d2)) };
        nearestDist2 = d2;
      }
    }
    actions.setScannerTarget(nearest);
  });
  return null;
}