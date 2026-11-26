# MoneyNoted — 0.3.4 / build 26

MoneyNoted is the app's display name. The launcher, React Native registration,
screen wordmark, native payment popup, unlock/permission/error messages, privacy
policy, web page metadata, iOS scaffold and local design-generation sources use
the new name. The Android launcher artwork remains the abstract ledger/check
symbol, with renamed resources and the existing Carbon + Cobalt palette.

The longer Home wordmark fits one line and scales down on narrow screens. The
payment popup retains its animations, compact-first behaviour and saved-first
transaction handling.

## Compatibility identifiers

These existing identifiers deliberately remain stable:

- Android application ID, Java namespace and package paths: `com.tracemymoney`.
- Android encryption aliases: `tracemymoney.transactions.v1` and
  `tracemymoney.vendors.lookup.v1`. Renaming these would make saved encrypted
  records or indexed merchant rules inaccessible.
- Browser demonstration keys: `trace.browser-demo.v1`, `trace.finance.demo.v1`,
  `trace.preferences.v1` and `trace.vendor-rules.demo.v1`.
- Existing notification route key `traceRoute`, private `trace-payment` intent
  identity, notification channels, database and preference filenames.
- iOS scaffold bundle identifier `org.reactjs.native.example.TraceMyMoney`,
  now explicit instead of being derived from the renamed product.
- The configured synthetic test AVD `TraceMoneyMVP`, historical APK/report
  filenames and the existing Git remote. No remote service was renamed.

No database schema or financial calculation changes are part of this rename.
Keep the installed app and use an in-place update signed with the existing local
testing certificate. Uninstalling or clearing storage can remove local data.

The current canonical APK filename is `artifacts/moneynoted-android-preview.apk`;
the old preview path can remain a local compatibility alias. Historical artifacts
retain their original filenames. Backup/restore remains a separately planned
feature and is not implemented by this naming change.

## Verification

The synthetic Android upgrade from 0.3.3/build 25 preserved all 471 encrypted
transaction rows, 22 merchant rules and three planning documents byte-for-byte,
including after MoneyNoted's first launch. Cold-process merchant capture and its
preselected native popup passed after the upgrade. The React Native Home and
Analytics screens loaded with the new component registration.

Checks passed: 237 JavaScript unit tests, 193 Android unit tests, 46 browser flows,
TypeScript, Android release/test APK builds, APK signature/alignment, and iOS
scaffold plist/project syntax. Xcode is not installed, so no iOS runtime build was
performed. This verification used the guarded synthetic emulator; no physical
phone was installed or modified. Detailed local evidence is in
`artifacts/moneynoted-verification.json` and `artifacts/moneynoted-upgrade/`.
