# MoneyNoted 0.3.6 · fast Save and acknowledgement

The native live-payment Save path previously decrypted the entire live history
for budget checks before returning, including on remarks-only draft updates.
Explicit Save forced another write and could queue behind a draft's full scan.
The pre-fix synthetic emulator benchmark reproduced 2.75s at 464 live rows and
3.12s at 714 rows after a brief typing pause.

The durable-write executor now saves only the record being edited. A financial
signature distinguishes budget-relevant amount/category/type/currency/date changes
from remarks, recipient and location updates. Unchanged writes are skipped while
explicit manual category learning is preserved.

`PopupDraftWriter` keeps the latest immutable queued draft and allows it to finish
after Activity dismissal. Save can wait for an already submitted matching revision
instead of submitting another copy. Only a successful current revision may show
confirmation; failure enables retry and preserves the entered fields.

`BudgetCheckQueue` has its own worker, combines bursts and checks a revision token
before publishing. Financial mutations invalidate older snapshots before commit;
reset prevents stale alerts. Budget alerts remain local and are recalculated at
the next process startup if a worker was interrupted. No schema, encryption key,
transaction IDs or remembered-vendor lookup format changed.

Manual Save changes immediately to “Saving…”. On success, the form contracts into
a small green-tick acknowledgement for 700ms, then dismisses. It uses “Expense
saved” for expenses and “Entry saved” for other entry types, with a local-storage
subtitle. The expanded backdrop and keyboard are removed; the homepage is never
launched. Reduced-motion preferences disable the size/tick animations. Automatic
saving remains silent. Screen-reader confirmation is provided in both native and
browser implementations.

Verification includes queue cancellation/coalescing/retry unit tests, browser
success/failure and retry, native acknowledgement only after durable storage,
background threshold delivery, and the live-history timing benchmark with an
active budget calculation in progress. Browser screenshots use labelled sample
data; the native popup retains FLAG_SECURE.
