// Renders a consumable's lucide icon by name, with a generic fallback.
// The icon name is data-driven (def.icon in items.js); this map keeps the
// React/lucide dependency out of the pure items registry so items.js stays
// plain data. Add new icon mappings here as consumables gain icons.
import { Apple, Droplet, Package, HeartPulse, Syringe } from "lucide-react";

// Keys are the def.icon strings passed in as `name` (see getConsumableIcon).
const ICONS = {
  Apple,
  Droplet,
  HeartPulse,
  Syringe,
};

export default function ConsumableIcon({ name, className }) {
  const Icon = ICONS[name] || Package;
  return <Icon className={className} />;
}