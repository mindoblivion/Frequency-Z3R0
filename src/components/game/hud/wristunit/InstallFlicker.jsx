// Brief "system update" flicker overlay shown when a module is installed.
// Covers the Wrist Unit screen with scanlines, a flickering status label,
// and a progress bar to reinforce the cybernetic wrist-unit aesthetic.
// The actual install action fires after the progress bar completes.
import { motion } from "framer-motion";

export default function InstallFlicker({ moduleName }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="absolute inset-0 z-50 flex items-center justify-center pointer-events-auto bg-black/70 backdrop-blur-[2px]"
    >
      <div className="absolute inset-0 hud-scanlines opacity-40" />
      <div className="relative text-center px-6">
        <motion.div
          animate={{ opacity: [1, 0.15, 1, 0.4, 1] }}
          transition={{ duration: 0.6, times: [0, 0.15, 0.4, 0.6, 1] }}
          className="font-mono text-sm tracking-[0.3em] hud-text-accent uppercase"
        >
          System Update
        </motion.div>
        <div className="mt-3 mx-auto h-1 w-48 max-w-[75vw] hud-bar-track overflow-hidden rounded-sm">
          <motion.div
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="h-full"
            style={{ background: "var(--hud-accent-primary)", boxShadow: "0 0 6px var(--hud-accent-primary)" }}
          />
        </div>
        <p className="mt-2 font-mono text-[10px] hud-text-secondary truncate max-w-[220px] mx-auto">
          Installing {moduleName}…
        </p>
      </div>
    </motion.div>
  );
}