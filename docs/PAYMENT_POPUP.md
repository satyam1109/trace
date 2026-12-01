# Payment popup — 0.3.2 build 24

A supported debit is saved to the encrypted ledger before attempting any popup.
There is no required form. This remains true with popup permission denied,
notifications disabled, no category selected or no remarks entered.

## Automatic popup control

Settings → Payment detection → **Show payment popups** controls automatic cards
independently of SMS capture and notification permission. The preference is stored
in the encrypted preferences document. Existing installs without the new setting
default to on; choosing off persists across restarts. No database-schema migration
or new permission is required.

Off prevents the automatic native activity from launching, while the saved record
and private notification fallback remain available. The native card rechecks the
preference before rendering to reject a queued automatic launch. Explicit
notification taps and the **Preview payment popup** action remain available.
App lock still takes precedence over reviewing payment details. Toggling popups
does not delete entries or change detection, location or budget-alert preferences.

Settings → **Privacy policy** is readable offline and is also linked from the SMS
consent sheet before permission is requested.

## Compact first

The native Android popup slides upward near the bottom of the screen. It starts
as a small rounded card with only a drag handle and the payment summary:

```text
moneynoted. / PAYMENT DETECTED
₹240.00
To Example Cafe
UPI · HDFC Bank · ••1234
```

These are illustrative values; the card uses the detected payment's actual
amount, method, bank, available masked suffix and recipient. Missing recipients
show “Unknown recipient”; account digits are omitted when unavailable. Long
recipients are capped at two lines in the compact card.

The surrounding screen is undimmed. A transparent host behind the compact card
receives outside taps solely to dismiss it; that tap is not forwarded to an
underlying app or payment button. An outside tap or downward swipe dismisses the card immediately, retaining the
payment. Ignoring it closes it after **five seconds**. No keyboard opens on entry.

## Preserve the current screen

The payment editor has no task affinity with the main app. Both automatic alerts
and notification taps use the same isolated launch intent, with a transaction-
specific URI so separate payments cannot reuse the wrong card. The task is hidden
from Recents and removed when finished. It never brings the MoneyNoted launcher task
forward. Home or the app already in use remains visible behind the translucent
card and returns to the foreground when the card closes. The transparent host
avoids Android's cross-task input sink swallowing outside taps; all visible
content, blur and animation remain on the small dialog window. System app-launch preview
and window transitions are disabled; the card keeps its own slide/scale animation.

This follows Android's [special notification activity guidance](https://developer.android.com/develop/ui/views/notifications/navigation).
When app lock is enabled, automatic popups remain suppressed. An explicit tap
on a private notification can open the locked app; an automatic launch cannot.

## Expand when wanted

Swipe upward on the summary/handle or tap it to expand. The sheet grows upward
with a short animation and a light backdrop, revealing the optional **Category**
picker first, then **Remarks**, optional location and **Save**. The header remains available to collapse it;
a downward swipe also collapses the expanded sheet. Collapsing preserves drafts.
Remarks allow 500 characters. Category offers Uncategorised, Food,
Clothes, Groceries, Travel, Bills & utilities, Health, Entertainment, Other and
Lent money. Edit still reveals the native recipient field; the browser sample's
Edit details opens the full, untimed transaction editor.

The empty category picker says **Choose category**. Food, Groceries and Travel
shortcuts appear only while uncategorised; using one is an explicit manual
selection and follows the same merchant-memory rules as the full chooser.
Existing remembered categories stay selected. Merely opening or ignoring the
picker never creates a merchant rule. The category menu uses the same soft 3D
vector artwork as History, Analytics and budgets; Travel uses a car and
Entertainment uses a TV. No category IDs or historical records are migrated.

Save is the single primary action. Edit details and Discard are equal-width
secondary actions with a **12dp horizontal gap** and 48dp minimum targets. Field
groups have separate spacing, and a divider separates the editor from its actions.
Adding location remains an explicit, optional foreground action.

Opening the sheet, focusing an input, typing or interacting with controls resets
the deadline to **ten seconds from the latest interaction**. This is an idle
window; it does not accumulate repeated extensions. A held drag pauses closing.
The category chooser and discard confirmation pause the countdown until closed.
Keep entry or Android Back on confirmation retains the payment.

**Save** immediately shows “Saving…” and disables duplicate actions. It waits only
for the latest captured draft to be written successfully. On success, the large
editor shrinks into a compact green-tick **Expense saved** card (or **Entry saved**
for lending/other types), remains visible for 700ms, and slides away. Only a manual
Save shows this acknowledgement; automatic timeout and outside dismissal stay quiet.
Storage failures keep the editor open with a retry message and never show success.

Pending intermediate drafts are coalesced, including when the Activity is closing;
the final immutable snapshot still reaches the repository. An unchanged,
successfully saved draft is not written again just because Save is tapped.

Live remarks, recipient and location edits do not scan transaction history for
budgets. Financial changes queue an optional, debounced budget check on a separate
worker; outdated calculations cannot deliver notifications after a newer edit or
reset. The worker skips history decryption when alerts are disabled or no active
monthly/category limit exists. Optional alerts are reconciled on process restart.
Otherwise the current fields save on expiry. Native drafts write after a 250ms
debounce and flush on Back, outside dismissal or app switching. Reopening a
notification preserves existing remarks/category. Configuration recreation keeps
the draft, expanded state and monotonic deadline. Save failures reveal/retain the
editor for retry. Late writes cannot recreate discarded records; serialized
location and metadata writes preserve each other.

## Finish and accessibility

The Carbon + Cobalt palette follows the saved light/dark/system preference,
with porcelain or charcoal surfaces, cobalt accents, medium 18 px corners and a fine border.
The prompt keeps its frosted overlay; ordinary app sections are matte.
Platform blur has an opaque fallback when unavailable or disabled. The entire dialog starts
hidden before its first frame, then slides and scales gently into place over
480ms with settling. Android 12+ cross-window blur is used when the device
supports and enables it. A listener switches to an opaque surface when blur is
disabled, including by device/system policy. This is an Android
adaptation, not Apple's Liquid Glass framework. Native FLAG_SECURE remains on;
no screenshot capture of underlying apps is used to create blur.

Android animator settings disable entry/exit/height motion when animations are
turned off. The sample counterpart respects reduced motion and browser reduced
transparency settings. Tap and accessible header actions provide an alternative
to swiping. Compact optional controls are hidden from accessibility/focus until
expanded. Scrollable content handles shorter screens and the keyboard. No new
permission, dependency, networking or rejected-SMS collection was introduced.

## Verification

Install the release APK and matching Android test APK on the isolated TraceMoneyMVP
AVD. `python3 scripts/verify-popup-emulator.py` refuses physical phones and checks
task isolation over Android Settings and the launcher (including an existing
MoneyNoted task, no launcher activity, and a notification tap), compact geometry,
undimmed/non-modal flags, a real upward finger gesture,
collapse/reopen, five/ten-second timing, automatic metadata saving, picker pause,
Save, optional fields, lending, immediate outside/downward dismissal and encrypted
persistence after process restart. Only its synthetic records are removed.
Results: `artifacts/popup-check.json`. Repeat with `--blur-disabled` to exercise
the opaque fallback; the script restores the previous emulator blur setting and
writes `artifacts/popup-glass-check.json`.

The browser interaction suite covers both sheet states alongside existing history,
manual entry and discard flows. Synthetic previews:
`artifacts/payment-popup-compact-mobile.png` and
`artifacts/payment-popup-expanded-mobile.png`. These show the browser counterpart;
native private content remains protected by FLAG_SECURE.

The SMS telephony smoke replay and location regression separately check capture
and optional GPS capture against the delivered APK hash. Emulator results do not
establish physical-device reliability. Update a phone with
`adb install --no-streaming -r`; never uninstall or clear its data for this update.

## Remembered vendor categories (build 15)

The popup remains visible for repeat vendors. A remembered expense category is assigned before persistence, displayed in the compact summary and preselected in the expanded picker. Explicit category choices upsert vendor memory; passive saves and remarks do not. See [vendor memory](VENDOR_MEMORY.md) for storage, matching and deletion behaviour.

## Optional location on user request

The expanded card offers **Add current location**. It requests approximate foreground
permission after the tap, pauses the countdown during the Android permission
dialog and bounded lookup, then gives ten idle seconds to finish editing.
The payment is already saved even if permission is denied or no fix is available.
An unfinished request is cancelled when the card pauses/closes. The SMS receiver
never accesses location. New coordinates use `source=user_request` with their
own capture timestamp; existing recorded locations remain unchanged. Background
and precise-location permissions are removed. The same optional action is available
in transaction details. Sample payments do not collect location.
