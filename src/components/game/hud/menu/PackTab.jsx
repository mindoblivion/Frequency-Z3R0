// Pack tab for the Menu overlay — inventory list. Each card is a
// PackItemCard: compact row with the description and effect stats revealed
// on hover (tap on touch).
import { useGame } from "@/game/store";
import PackItemCard from "./PackItemCard";

export default function PackTab() {
  const { inventory } = useGame();
  const count = inventory.reduce((n, s) => n + s.quantity, 0);
  if (count === 0) {
    return <p className="text-xs text-neutral-300/60">Your pack is empty. The valley provides — eventually.</p>;
  }
  return (
    <div className="space-y-2">
      {inventory.map((stack) => (
        <PackItemCard key={stack.id} stack={stack} />
      ))}
    </div>
  );
}