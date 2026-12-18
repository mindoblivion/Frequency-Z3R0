// FREQUENCY ZERO title card: the finished key art (squad + wordmark)
// served full-bleed. object-contain preserves the entire image — all four
// characters and the wordmark stay visible at every aspect ratio without
// cropping or stretching. The dark base fill covers any letterbox gaps;
// a gradient floor keeps the flavor line and buttons legible.
const KEY_ART =
  "https://media.base44.com/images/public/6aa09cc0fce218cfd0eec03e/ad9da2450_edited_image_f6418b22-356f-4ee7-a0b5-3f14388cf04e_01.png";

export default function TitleScreen({ interactive = false, onClick, children }) {
  return (
    <div
      className={`absolute inset-0 overflow-hidden bg-[#121216] ${interactive ? "pointer-events-auto" : "pointer-events-none"}`}
      onClick={onClick}
    >
      <img
        src={KEY_ART}
        alt="Frequency Zero key art"
        draggable={false}
        className="absolute inset-0 h-full w-full object-contain object-center select-none"
      />
      {/* legibility: dark floor under the buttons, faint top scrim */}
      <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
      <div className="absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-black/45 to-transparent" />
      {/* flavor line + buttons ride the bottom third; wordmark stays clear */}
      <div
        className={`absolute inset-0 flex flex-col items-center justify-end gap-5 px-6 pb-10 text-center ${
          interactive ? "pointer-events-auto" : ""
        }`}
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-neutral-200/70">
          The grid is dead. The frequency isn't.
        </p>
        <div className="flex w-full max-w-xs flex-col items-center gap-3">{children}</div>
      </div>
    </div>
  );
}