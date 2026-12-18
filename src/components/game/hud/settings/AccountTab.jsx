// Settings → Account tab. Contains the Danger Zone with a Delete Account
// action backed by an AlertDialog confirmation. Deletion purges the user's
// GameSave "main" slot records and the user account via the deleteAccount
// backend function, then calls logout. Shows honest success/failure feedback.
import { useState } from "react";
import { Trash2, AlertTriangle } from "lucide-react";
import { base44 } from "@/api/base44Client";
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

export default function AccountTab() {
  const [status, setStatus] = useState(null); // null | "deleting" | "success" | "error"
  const [errorMsg, setErrorMsg] = useState("")
  const [successNote, setSuccessNote] = useState(null);

  const handleDelete = async (e) => {
    // prevent AlertDialog auto-close so we can show in-dialog status
    e.preventDefault();
    setStatus("deleting");
    setErrorMsg("");
    try {
      const res = await base44.functions.invoke("deleteAccount", {});
      if (res.data?.error) {
        setStatus("error");
        setErrorMsg(res.data.error);
        return;
      }
      setStatus("success");
      setSuccessNote(res.data?.note || null);
      // give the user a moment to read the confirmation, then log out
      setTimeout(() => base44.auth.logout(), 3000);
    } catch (err) {
      setStatus("error");
      setErrorMsg(
        err?.response?.data?.error ||
          err.message ||
          "Something went wrong. Please try again or contact support."
      );
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-mono text-sm tracking-[0.2em] text-teal-200">ACCOUNT</h3>
        <p className="mt-1 text-xs text-neutral-300/70">
          Manage your account and saved progress in the valley.
        </p>
      </div>

      <div className="rounded-sm border border-red-800/50 bg-red-950/30 p-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-red-400" />
          <span className="font-mono text-xs uppercase tracking-wider text-red-300">Danger Zone</span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-neutral-300/80">
          Permanently delete your account and all saved progress. This removes
          your user record and the GameSave &ldquo;main&rdquo; slot — the valley
          ledger entry that stores your zone position, stats, survival,
          reputation, inventory, quests, party, perks, and progression. This
          action cannot be undone.
        </p>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button
              type="button"
              disabled={status === "deleting" || status === "success"}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-sm border border-red-500/60 bg-red-500/15 px-4 py-3 text-sm font-semibold text-red-100 transition-colors hover:bg-red-500/25 disabled:opacity-40"
            >
              <Trash2 className="h-4 w-4" />
              {status === "deleting" ? "Deleting\u2026" : "Delete Account"}
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent className="max-w-[90vw] rounded-lg">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-red-200">Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently remove your account and all saved
                progress &mdash; your zone position, stats, survival,
                reputation, inventory, party, quests, perks, and progression.
                The valley will not remember you. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {status === "success" && (
              <p className="text-sm text-lime-400">
                {successNote || "Account deleted. Logging out\u2026"}
              </p>
            )}
            {status === "error" && (
              <p className="text-sm text-red-400">
                {errorMsg || "Deletion failed. Please try again or contact support."}
              </p>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={status === "deleting"}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                disabled={status === "deleting"}
                className="bg-red-600 text-red-50 hover:bg-red-700"
              >
                {status === "deleting" ? "Deleting\u2026" : "Yes, delete everything"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {status === "success" && (
          <p className="mt-2 text-xs text-lime-300">
            {successNote || "Account deleted. You will be logged out shortly."}
          </p>
        )}
        {status === "error" && (
          <p className="mt-2 text-xs text-red-300">
            {errorMsg || "Deletion failed. Please try again or contact support."}
          </p>
        )}
      </div>
    </div>
  );
}