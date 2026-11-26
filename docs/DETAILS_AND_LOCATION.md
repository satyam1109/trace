# Remarks, categories and optional foreground location - 0.3.2 / build 24

## Add a location when you want

1. Expand the native payment popup, or open a saved transaction from History.
2. Tap **Add current location**. This is optional; the payment is already saved.
3. Allow approximate location while using MoneyNoted, if Android asks. No background
   or precise-location permission is requested.
4. MoneyNoted tries one bounded estimate. A recent fix can be reused if it is at most
   30 seconds old; otherwise the request ends after five seconds.
5. The result is encrypted with the entry and labelled with the time it was added.
   It is not proof of where the earlier payment happened.

The countdown pauses during the popup permission dialog and lookup, then resumes
with ten idle seconds. Declining permission or an unavailable fix leaves the
payment intact and permits a manual retry. Closing/leaving the popup or details
screen cancels an unfinished request. There is no continuous subscription,
foreground location service or automatic request from the SMS receiver.

Approximate coordinates are rounded to two decimal places with an accuracy radius
of at least 1,500 metres. New records use `source=user_request`. Previously saved
locations, including precise or SMS-receipt locations from older releases, remain
unchanged. Existing automatic-location preferences are ignored; no schema change
or destructive data migration is used. Empty legacy pending states display as
not requested. A saved location is not automatically refreshed or overwritten.

Open in Maps sends the selected coordinates to an external maps URL only after a
user tap. Sample records and the browser preview never collect live location.

## Remarks and category

Remarks are optional, can contain line breaks and are searchable. The category
dropdown includes built-in and custom expense categories and Lent money. Metadata
edits preserve a saved location. Late location callbacks cannot recreate a deleted
transaction. All financial/location payloads use the existing Keystore-backed
AES-GCM storage.

## Verification

`python3 scripts/verify-location-emulator.py` refuses physical phones and every
AVD except TraceMoneyMVP. Its synthetic checks cover permission cancellation,
paused popup timing, real emulator SMS delivery with no automatic location even
when an obsolete opt-in flag is present, explicit native-button capture,
approximate rounding, capture timestamps, encrypted persistence, edit retention,
non-foreground rejection, cancellation, stale/future fixes and discard safety.
Use only the matching release/test APKs. The report is `artifacts/location-check.json`.

Actual GPS/network acquisition on a physical device still needs acceptance testing.
