# MoneyNoted: pre-payment Google Play review

Reviewed on 20 November 2026. **Decision: HOLD — do not pay based on an assurance
that this version will be accepted.** There is a policy route for SMS-based
budgeting, but Google has not reviewed MoneyNoted. Local checks cannot grant that
permission exception, verify the publisher's identity, or approve the listing.

**21 November update:** version 0.3.1/build 23 adds the offline policy with the
publisher-provided support contacts, a hosting-ready static policy page, a link
before SMS consent, and an independent persisted automatic-popup control. The
policy is not yet deployed to a public HTTPS URL. Production signing, background
location, account classification and Google review remain outstanding. The
20 November check results below describe that audit, not certification of a
later artifact. See [next steps in Hindi](PLAY_STORE_NEXT_STEPS_HI.md).

The US$25 charge is a **one-time developer-account registration fee**, not a
monthly, quarterly or annual subscription. It purchases account registration;
it does not guarantee approval of this app.

**21 November location update:** 0.3.2/build 24 replaces automatic receipt-time
location with an explicit Add current location action. Background and precise
location permissions are removed; the old automatic preference is ignored.
Requests use approximate foreground access and are cancelled on leaving the
screen. Public policy hosting, production signing, publisher verification and
Google SMS review remain outstanding. Historical findings below describe the
20 November audit where indicated.

## Scope and limits

Reviewed the Android manifest, release configuration and packaged APK, native
SMS receiver/parser, encrypted persistence, diagnostics, notification/popup
handling, app-lock flow, permission disclosures, data reset, JavaScript dependency
graph and Google's current publishing policies. Ran Android release lint, built
an Android App Bundle, checked TypeScript and ran the JavaScript unit tests.

This is a source/build preflight, **not an independent penetration test or Google
Play approval**. No phone data was read, reset or migrated. No developer account
was created, payment made, app submitted, support message sent or key rotated.

## Findings requiring action before payment/submission

| Finding | Assessment | Action |
| --- | --- | --- |
| Release still signed with the template Android Debug key | Confirmed submission blocker | Configure a private production upload key and Play App Signing. Do not publish or reuse the public debug key. Plan a tested data-transfer route for the existing sideloaded installation before changing its signing identity; do not uninstall it to resolve a signature mismatch. |
| Restricted incoming-SMS permission | Eligible use case, not approved | Declare the SMS-based money-management exception. Document the core feature prominently and prepare a synthetic demonstration of consent, real receiver capture and persistence. A manual-entry fallback does not eliminate the need for approval of automatic SMS capture. |
| Background location | Removed in 0.3.2/build 24 | The manifest no longer requests background or precise location. SMS receipt never starts capture; an explicit user action requests an approximate foreground fix. Payment saving is independent of permission or location availability. Foreground disclosures and final device validation still apply. |
| Public privacy policy and contact | Policy and contacts added on 21 November; public hosting pending | The full text is in Settings → Privacy policy and `docs/PRIVACY_POLICY.md`, with the static copy at `public/privacy.html`. Deploy to a public HTTPS URL and enter that URL in Play Console. Keep it in sync with actual features. A bundled policy alone does not finish the store-listing requirement. |
| Publisher/account classification | Unresolved | Google's account policy requires an organization for financial products/services, and its financial-services definition includes management of money. Do not assume a personal account is suitable merely because MoneyNoted is offline. Confirm the appropriate route before registration; use organization verification if required, including D-U-N-S and website requirements. This is a policy interpretation question, not evidence of eligibility for a personal account. |
| Store declarations and testing | Not performed in Play Console | Complete Data safety, financial-features, age/content-rating, ads and other applicable declarations, support details and accurate screenshots. Complete account/device verification and required testing. New personal accounts, if applicable, need 12 continuous opted-in closed testers for at least 14 days before applying for production access. |
| Overlay/popup behavior | Independent automatic-popup switch added on 21 November; policy acceptance not established | The encrypted preference controls native automatic launches; explicit review and notification fallback remain available. Still review behaviour on multiple physical devices. There is no full-screen-intent or accessibility permission in the release manifest. |
| Development tooling advisory | One moderate advisory with six affected package entries remains | `minimatch` 10.2.6 and its TypeScript-ESLint dependents are affected by GHSA-g3hv-75wg-m249. Compatible updates did not remove it. Review a supported lint-toolchain update rather than force a major override. The affected tooling is development-only and absent from the inspected release JavaScript source map. It is not proof of a mobile exploit or an automatic Play rejection. |

## Controls observed

- The release APK requests `RECEIVE_SMS`, not inbox-history `READ_SMS`, `SEND_SMS`,
  contacts, call logs, accessibility or broad installed-app queries. Incoming SMS
  access is still broad: Android does not offer a bank-message-only permission.
- Detection starts disabled and the in-app explanation precedes the Android
  permission request. It explains access to non-bank messages, local filtering,
  no SMS-text upload, and disabling capture.
- The receiver requires the system `BROADCAST_SMS` permission and checks the
  received action. The payment activity is not exported. There is no public
  deep-link handler for transaction IDs.
- Supported financial fields are AES-GCM encrypted before Room persistence, with
  Android Keystore keys, fresh cipher-generated IVs and record ID authentication.
  Planning and vendor-rule payloads are encrypted too. Receipt timestamps, record
  identifiers and sample flags remain metadata; this is not whole-file database
  encryption. Vendor indexes use a separate keyed HMAC.
- The parser ignores unsupported senders, OTPs and non-spend messages. Raw SMS
  bodies are not stored in transaction rows. This is template parsing, not
  cryptographic verification that money moved and not universal bank coverage.
- Diagnostics store fixed status codes/counts/timestamps, not messages, recipient
  names, remarks or coordinates. Inspected production exception logging uses
  fixed text rather than SMS/financial payloads.
- The inspected release APK has no `INTERNET` permission, is not debuggable, and
  disables cleartext traffic. No ads, cloud or telemetry SDK was found in the
  inspected app configuration. A user choosing "Open in Maps" does pass the
  selected coordinates to an external maps URL; the privacy policy must describe
  that user-initiated action accurately.
- Notifications use generic text, secret lock-screen visibility and immutable
  PendingIntents. When app lock is enabled, automatic financial popups are
  suppressed. Authentication uses Android biometrics/device credentials; MoneyNoted
  does not collect the device PIN. The lock is an application UI control, not a
  claim of biometric-bound encryption keys or resistance to a compromised device.
- Android backup and device transfer are excluded. Reset controls remove local
  transaction/planning/vendor data and diagnostics. Deletion was inspected in
  source, not executed on the user's phone. A retention policy must not promise
  forensic erasure from flash storage or key destruction beyond what the code does.

## Fixes completed during this review

1. Moved Android 8.1 navigation-bar attributes and Android 10 contrast attributes
   into version-qualified style resources. This resolves four `NewApi` lint
   errors without changing the supported minimum Android version or newer-phone
   appearance. No lint baseline or suppression was used to hide the errors.
2. Declared telephony hardware optional because manual/cash tracking works without
   SMS hardware. This resolves the fifth lint error and avoids an unnecessary
   device filter. It does not add or expand a permission.
3. Applied compatible tooling dependency updates: `body-parser` 2.3.0 → 2.4.0,
   `joi` 17.13.8 → 17.13.9, `fast-xml-parser` 5.11.2 → 5.12.1, plus its
   `fast-xml-builder` and `is-unsafe` dependencies. No forced major upgrade or
   install script was used. The two high findings and one low finding were removed.

No SMS parsing, storage schema, background-location feature, popup behavior or
signing identity was changed. No APK was installed, pushed or published.

## Check results

| Check | Result and boundary |
| --- | --- |
| Full Android `lintRelease`, before fixes | 5 errors, 38 warnings; failed |
| Full Android `lintRelease`, after fixes | 0 errors, 38 warnings; passes; warnings remain for review |
| Android `bundleRelease`, after fixes | Passes, but **debug-signed and not ready for Play upload** |
| TypeScript | Passes |
| JavaScript unit tests | 227 tests across 6 suites pass |
| Full npm audit, before updates | 9 affected entries: 2 high, 6 moderate, 1 low |
| Full npm audit, after updates | 6 moderate affected entries from the one development-tooling advisory; no high/critical/low entries |
| npm audit with development dependencies omitted, after updates | 0 reported advisories; this is an npm advisory-database check, not a complete security assessment |
| Release bundle source-map inspection | The three patched CLI packages and remaining affected lint-tooling packages are absent; this does not scan every possible native-library vulnerability |
| Existing v0.3.0/build22 APK | Signer is Android Debug; no Internet permission; no raw SMS field found in native persistence |
| Existing APK native packaging | ZIP alignment check passes with 16 KiB option; all 12 64-bit ELF libraries have load alignment of at least 16 KiB. A 16 KiB device runtime test was not performed |
| Google review, identity verification, listing and closed test | Not performed; cannot be replaced by the preceding local checks |

The existing APK is the preceding preview, SHA-256
`3492b1372304ace4701d7a5559f1ca102ea627a15f1bf7a03513bfe3c2b38931`.
The resource and dependency fixes are in source and the newly generated internal
bundle; the downloadable preview APK was not overwritten or relabelled.

Local evidence lives in ignored `artifacts/play-preflight-*.json` and `.log`
files. Re-run these checks against the final production-signed artifact and
complete device testing before submission; these results are not a perpetual
security guarantee.

## Official policy references

- [Registration and one-time fee](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en)
- [SMS use cases and review](https://support.google.com/googleplay/android-developer/answer/10208820?hl=en)
- [Background location](https://support.google.com/googleplay/android-developer/answer/9799150?hl=en)
- [User data, consent and privacy policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en)
- [Financial services definition](https://support.google.com/googleplay/android-developer/answer/9876821?hl=en)
- [Account types](https://support.google.com/googleplay/android-developer/answer/13634885?hl=en)
- [Android signing](https://developer.android.com/studio/publish/app-signing)
- [Closed testing](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)
- [16 KiB compatibility](https://developer.android.com/guide/practices/page-sizes)
