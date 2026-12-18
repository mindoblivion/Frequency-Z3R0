// Wrist-unit field map overlay. Renders a top-down canvas of the current zone:
// dark fog broken by terrain blobs where the player has walked (fog-of-war),
// named location markers (story-gated ones only appear once unlocked, the rest
// once walked near), and the player's position + facing. Shows an in-map
// "new location discovered" banner when a discovery is pending.
//
// Mobile-portrait redesign: canvas fills most of the panel, larger cyan player
// marker, distinct location icons with readable labels, N/S/E/W compass marks,
// and map padding so markers never sit against edges.
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useGameSelector, getState, actions } from "@/game/store";
import { useBackButton } from "@/game/backNav";
import { ZONES, OVERWORLD_ENTRANCES, FLAGS } from "@/game/world";
import { playerPosition } from "@/game/playerRef";
import { MARKER_GATES } from "@/game/mapMarkers";
import { PANEL } from "./hudKit";

const CELL = 3;
const PAD_FRAC = 0.07; // fraction of canvas reserved as padding on each side

function nearExplored(explored, x, z) {
  const tx = Math.round(x / CELL);
  const tz = Math.round(z / CELL);
  for (const key of explored) {
    const [cx, cz] = key.split(",").map(Number);
    if (Math.abs(cx - tx) <= 2 && Math.abs(cz - tz) <= 2) return true;
  }
  return false;
}

export default function MapPanel() {
  const state = useGameSelector((s) => ({
    mapOpen: s.mapOpen,
    combat: s.combat,
    dialogue: s.dialogue,
    paused: s.paused,
    mapDiscovery: s.mapDiscovery,
    zone: s.zone,
  }));
  const canvasRef = useRef();
  const containerRef = useRef();
  const hitRef = useRef([]); // visible markers' screen+world coords (drawn last frame)
  const [picked, setPicked] = useState(null); // clicked-marker info line
  const [canvasSize, setCanvasSize] = useState(320);
  const { mapOpen, combat, dialogue, paused, mapDiscovery, zone } = state;
  const open = mapOpen && !combat && !dialogue && !paused;

  useBackButton(open, () => actions.setMapOpen(false));

  // clear the tapped-marker info line whenever the map closes
  useEffect(() => {
    if (!open) setPicked(null);
  }, [open]);

  // tap a marker/flag: show its name, distance, and direction from the player
  const onMapClick = (e) => {
    const hits = hitRef.current || [];
    const cv = canvasRef.current;
    if (!cv || !hits.length) return;
    const rect = cv.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * canvasSize;
    const cy = ((e.clientY - rect.top) / rect.height) * canvasSize;
    let best = null;
    let bestD = 16;
    for (const h of hits) {
      const d = Math.hypot(h.sx - cx, h.sy - cy);
      if (d < bestD) {
        bestD = d;
        best = h;
      }
    }
    if (!best) {
      setPicked(null);
      return;
    }
    const dx = best.wx - playerPosition.current.x;
    const dz = best.wz - playerPosition.current.z;
    const dist = Math.max(1, Math.round(Math.hypot(dx, dz)));
    // 0° = north (−z), clockwise
    const ang = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
    const dir = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(ang / 45) % 8];
    setPicked(`${best.label} — ${dist} m ${dir} · walk there and press [E]`);
  };

  // auto-close if a fight/dialogue/pause starts while open
  useEffect(() => {
    if (mapOpen && (combat || dialogue || paused)) actions.setMapOpen(false);
  }, [mapOpen, combat, dialogue, paused]);

  // Esc / M to close
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.code === "Escape" || e.key === "m" || e.key === "M") actions.setMapOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Responsive canvas: measure the container and set the canvas buffer to match
  // its display width, keeping the map square and sharp.
  useEffect(() => {
    if (!open) return;
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0].contentRect.width;
      if (w > 0) setCanvasSize(Math.max(200, Math.floor(w)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  // canvas draw loop — reads live state each tick so player movement + any
  // newly explored cells / unlocked markers appear without re-subscribing
  useEffect(() => {
    if (!open) return;
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const draw = () => {
      const S = canvasSize;
      const s = getState();
      const zone = ZONES[s.zone];
      const B = zone.bounds;
      const pad = S * PAD_FRAC;
      const inner = S - 2 * pad;
      const sc = inner / (2 * B);
      const w2c = (x, z) => [pad + (x + B) * sc, pad + (z + B) * sc];
      const hits = []; // visible markers this frame, for tap targeting
      ctx.fillStyle = "#0a1412";
      ctx.fillRect(0, 0, S, S);
      // fog-of-war: terrain blobs where the player has walked
      const explored = s.explored[s.zone] || [];
      for (const key of explored) {
        const [cx, cz] = key.split(",").map(Number);
        const [px, py] = w2c(cx * CELL, cz * CELL);
        const r = CELL * sc * 1.25;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, zone.groundColor);
        g.addColorStop(0.6, zone.groundColor);
        g.addColorStop(1, "rgba(10,20,18,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // zone border (inset by padding)
      ctx.strokeStyle = "rgba(45,212,191,0.22)";
      ctx.lineWidth = 1;
      ctx.strokeRect(pad, pad, inner, inner);
      // N/S/E/W compass labels
      ctx.fillStyle = "rgba(20,184,166,0.45)";
      ctx.font = "bold 10px ui-monospace, monospace";
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.fillText("N", S / 2, pad / 2);
      ctx.fillText("S", S / 2, S - pad / 2);
      ctx.fillText("W", pad / 2, S / 2);
      ctx.fillText("E", S - pad / 2, S / 2);
      ctx.textAlign = "left";
      // markers — in-region interactables, or overworld region entrances
      const isOverworld = s.zone === "overworld";
      const markers = isOverworld ? OVERWORLD_ENTRANCES : zone.interactables;
      for (const m of markers) {
        let visible, color, label;
        if (isOverworld) {
          const locked = !!(m.gate && !s.flags[m.gate]);
          visible = nearExplored(explored, m.x, m.z);
          color = locked ? "#f59e0b" : "#22d3ee";
          label = locked ? `${m.label} — impassable` : m.label;
        } else {
          const gate = MARKER_GATES[m.id];
          visible = gate ? gate(s) : nearExplored(explored, m.x, m.z);
          color = gate ? "#22d3ee" : "#5eead4";
          label = m.label;
        }
        if (!visible) continue;
        const [px, py] = w2c(m.x, m.z);
        hits.push({ sx: px, sy: py, wx: m.x, wz: m.z, label });
        // marker dot with ring
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(204,251,241,0.3)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.stroke();
        // label with background for readability
        ctx.font = "10px ui-monospace, monospace";
        const metrics = ctx.measureText(label);
        ctx.fillStyle = "rgba(10,20,18,0.75)";
        ctx.fillRect(px + 9, py - 7, metrics.width + 4, 14);
        ctx.fillStyle = "rgba(204,251,241,0.95)";
        ctx.fillText(label, px + 11, py);
      }
      // flags — always-visible navigation beacons (cyan-teal when activated)
      for (const f of FLAGS) {
        if (f.zone !== s.zone) continue;
        const activated = !!s.flags[f.id];
        const [fpx, fpy] = w2c(f.x, f.z);
        hits.push({ sx: fpx, sy: fpy, wx: f.x, wz: f.z, label: f.label });
        ctx.fillStyle = activated ? "#39d0c0" : "#f59e0b";
        ctx.beginPath();
        ctx.moveTo(fpx, fpy - 6);
        ctx.lineTo(fpx + 5, fpy);
        ctx.lineTo(fpx, fpy + 6);
        ctx.lineTo(fpx - 5, fpy);
        ctx.closePath();
        ctx.fill();
        // label with background
        ctx.font = "10px ui-monospace, monospace";
        const metrics = ctx.measureText(f.label);
        ctx.fillStyle = "rgba(10,20,18,0.75)";
        ctx.fillRect(fpx + 8, fpy - 7, metrics.width + 4, 14);
        ctx.fillStyle = "rgba(204,251,241,0.95)";
        ctx.fillText(f.label, fpx + 10, fpy);
      }
      // player position + facing — larger cyan directional marker
      const [px, py] = w2c(playerPosition.current.x, playerPosition.current.z);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(((playerPosition.current.yaw || 0) * Math.PI) / 180);
      ctx.shadowColor = "#22d3ee";
      ctx.shadowBlur = 8;
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(6, 7);
      ctx.lineTo(0, 4);
      ctx.lineTo(-6, 7);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
      hitRef.current = hits;
    };
    draw();
    const id = setInterval(draw, 90);
    return () => clearInterval(id);
  }, [open, canvasSize]);

  if (!open) return null;
  const zoneData = ZONES[zone];

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-[2px] pointer-events-auto"
      style={{
        paddingTop: "calc(1rem + env(safe-area-inset-top))",
        paddingBottom: "calc(1rem + env(safe-area-inset-bottom))",
        paddingLeft: "calc(1rem + env(safe-area-inset-left))",
        paddingRight: "calc(1rem + env(safe-area-inset-right))",
      }}
    >
      <div className={`w-[86vw] max-w-[400px] p-3 ${PANEL}`}>
        <div className="flex items-center justify-between">
          <div className="font-mono text-[10px] uppercase tracking-[0.3em] hud-text-accent">WRIST UNIT // FIELD MAP</div>
          <button
            type="button"
            onClick={() => actions.setMapOpen(false)}
            className="inline-flex items-center justify-center hud-text-secondary transition-opacity hover:opacity-80"
            aria-label="Close map"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.25em] hud-text-muted">{zoneData.name}</div>
        <div ref={containerRef} className="mt-2">
          <canvas
            ref={canvasRef}
            width={canvasSize}
            height={canvasSize}
            onClick={onMapClick}
            className="block w-full cursor-pointer"
            style={{ imageRendering: "pixelated" }}
          />
        </div>
        {picked && (
          <div className="mt-2 hud-card px-2.5 py-1.5">
            <div className="font-mono text-[10px] hud-text">{picked}</div>
          </div>
        )}
        {mapDiscovery && (
          <div className="mt-2 hud-card hud-panel-primary px-2.5 py-1.5">
            <div className="font-mono text-[9px] uppercase tracking-[0.25em] hud-text-accent">New location discovered</div>
            <div className="font-mono text-[11px] hud-text">{mapDiscovery.name}</div>
          </div>
        )}
        <div className="mt-2 text-center font-mono text-[9px] uppercase tracking-[0.25em] hud-text-muted">M / Esc — close</div>
      </div>
    </div>
  );
}