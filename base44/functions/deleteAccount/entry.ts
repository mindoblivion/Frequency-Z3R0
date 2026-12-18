// Account deletion: purges the user's GameSave "main" slot records, then
// deletes the user account itself. Called from the Settings → Account tab.
//
// Ordering matters: save records are purged FIRST, while the caller's user
// record still exists — platform calls made after the account is deleted fail
// with "User not found" because the request's user can no longer be resolved.
// The account deletion is therefore the very last platform call.
//
// Every step is logged so failures observed in the field can be traced to the
// exact call that produced them.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

const OWNER_NOTE =
  'Your saved game data was deleted. The app owner account itself cannot be ' +
  'deleted from within the app — it is removed from the dashboard Users page instead.';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);

    // Resolve the caller. "User not found" here means the account record is
    // already gone (e.g. a retry after a completed deletion): report success
    // so the client logs out instead of surfacing an error.
    let user = null;
    try {
      user = await base44.auth.me();
      console.log('[deleteAccount] me() -> id:', user?.id, 'role:', user?.role);
    } catch (e) {
      const msg = e?.message || '';
      console.log('[deleteAccount] me() threw:', msg);
      if (/user not found/i.test(msg)) {
        return Response.json({ success: true, alreadyDeleted: true });
      }
      return Response.json({ error: 'Could not verify your session. Please log in again.' }, { status: 401 });
    }
    if (!user?.id) {
      return Response.json({ error: 'Could not verify your session. Please log in again.' }, { status: 401 });
    }

    // 1. Purge the caller's GameSave "main" records. Service role bypasses
    // RLS; if it is unavailable in this invocation context, fall back to the
    // user-scoped client, which may still delete the caller's own records.
    let savesDeleted = 0;
    let saves = [];
    try {
      saves = await base44.asServiceRole.entities.GameSave.filter(
        { slot: 'main', created_by_id: user.id }, '-updated_date', 50
      );
    } catch (e) {
      console.log('[deleteAccount] service-role save filter threw:', e?.message);
      saves = await base44.entities.GameSave.filter(
        { slot: 'main', created_by_id: user.id }, '-updated_date', 50
      );
    }
    console.log('[deleteAccount] purge found', saves.length, 'save record(s)');
    for (const save of saves) {
      try {
        await base44.asServiceRole.entities.GameSave.delete(save.id);
      } catch (e) {
        console.log('[deleteAccount] service-role save delete threw:', e?.message);
        await base44.entities.GameSave.delete(save.id);
      }
      savesDeleted++;
    }

    // 2. Delete the account itself — the last platform call, since no further
    // calls are possible once the caller's user record is gone.
    try {
      await base44.asServiceRole.entities.User.delete(user.id);
      console.log('[deleteAccount] account deleted');
    } catch (e) {
      const msg = e?.message || 'Account deletion failed';
      console.log('[deleteAccount] User.delete threw:', msg);
      if (/owner of the app/i.test(msg)) {
        // The platform refuses in-app deletion of the owner account. The
        // app-side data is gone; the account itself is removed via dashboard.
        return Response.json({ success: true, accountDeleted: false, savesDeleted, note: OWNER_NOTE });
      }
      if (/user not found/i.test(msg)) {
        // No account record exists to delete — everything removable is removed.
        return Response.json({ success: true, accountDeleted: false, alreadyDeleted: true, savesDeleted });
      }
      return Response.json({ error: msg }, { status: 500 });
    }

    return Response.json({ success: true, accountDeleted: true, savesDeleted });
  } catch (error) {
    console.log('[deleteAccount] fatal:', error?.message, error?.stack);
    return Response.json({ error: error.message || 'Account deletion failed' }, { status: 500 });
  }
}