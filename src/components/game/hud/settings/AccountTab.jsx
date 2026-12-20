// Settings → Account tab. The game has no accounts (auth scaffold deleted
// Dec 20, 2026); this tab manages the local save only. The Danger Zone
// deletes the local "main" save slot after confirmation.
import { useState } from "react";
import { Trash2, AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

const LOCAL_KEY = "freqz3r0_save_main";

export default function AccountTab() {
  const [status, setStatus] = useState(null); // null | "success" | "error"
  const [errorMsg, setErrorMsg] = useState("");

  const handleDelete = (e) => {
    e.preventDefault();
    try {
      localStorage.removeItem(LOCAL_KEY);
      setStatus("success");
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      setStatus("error");
      setErrorMsg(err.message || "Something went wrong. Please try again.");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-mono text-sm tracking-[0.2em] text-teal-200">ACCOUNT</h3>
        <p className="mt-1 text-xs text-neutral-300/70">
          No account needed — your progress is saved on this device only.
        </p>
      </div>

      <div className="rounded-sm border border-red-800/50 bg-red-950/30 p-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-red-400" />
          <span className="font-mono text-xs uppercase tracking-wider text-red-300">Danger Zone</span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-neutral-300/80">
          Permanently delete your saved progress on this device. This removes
          the local &ldquo;main&rdquo; save slot — zone position, stats,
          survival, reputation, inventory, quests, party, perks, and
          progression. This action cannot be undone.
        </p>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button
              type="button"
              disabled={status === "success"}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-sm border border-red-500/60 bg-red-500/15 px-4 py-3 text-sm font-semibold text-red-100 transition-colors hover:bg-red-500/25 disabled:opacity-40"
            >
              <Trash2 className="h-4 w-4" />
              Delete Local Save
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent className="max-w-[90vw] rounded-lg">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-red-200">Delete your local save?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently remove your saved progress on this
                device &mdash; zone position, stats, survival, reputation,
                inventory, party, quests, perks, and progression. The valley
                will not remember you. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {status === "success" && (
              <p className="text-sm text-lime-400">Local save deleted. Restarting&hellip;</p>
            )}
            {status === "error" && (
              <p className="text-sm text-red-400">{errorMsg || "Deletion failed. Please try again."}</p>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-red-600 text-red-50 hover:bg-red-700"
              >
                Yes, delete everything
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {status === "success" && (
          <p className="mt-2 text-xs text-lime-300">Local save deleted. Restarting shortly.</p>
        )}
        {status === "error" && (
          <p className="mt-2 text-xs text-red-300">{errorMsg || "Deletion failed. Please try again."}</p>
        )}
      </div>
    </div>
  );
}
