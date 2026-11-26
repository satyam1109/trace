# MoneyNoted Privacy Policy

Effective 21 November 2026

MoneyNoted helps you track expenses and budgets on your Android phone. Supported payment SMS are processed on your device. Your ledger is stored locally, and no sign-in or bank connection is required.

Support and privacy contact: satyamlearnings@gmail.com · +91 9548149557

## 1. Scope and privacy contact

This policy describes how the current Android version of MoneyNoted accesses, uses, stores and shares information. It covers automatic expense detection, manual entries, budgets, savings goals, lending records, vendor categories, payment popups and optional location. Future features that change these practices will require an updated policy.

For support or privacy questions about MoneyNoted, email satyamlearnings@gmail.com or call +91 9548149557. MoneyNoted does not provide remote access to the ledger stored on your phone.

## 2. Information processed on your phone

MoneyNoted processes the information needed to create and manage your local records. Accessing information locally does not mean it is sent to the developer.

- Payment records: amount, bank or issuer, account or card suffix, payment method, recipient or merchant, transaction reference, receipt time and any transaction date/time entered by you.
- Information you enter: income, expenses, remarks, categories, budgets, savings goals and contributions, lending records and repayments, an optional display name, currency and preferences.
- Remembered vendors: a vendor name and category when you explicitly select a category. MoneyNoted normalises capitalisation and spaces for matching; it does not learn a rule from an uncategorised payment.
- Optional location: approximate coordinates, an accuracy estimate and location-fix/capture times only when you explicitly tap Add current location in a payment popup or transaction details and grant foreground location permission.
- Local diagnostics: the number of incoming SMS checked, the last receipt time and a fixed processing-result code. Diagnostics do not retain SMS text, sender names, recipient names, remarks or coordinates.

## 3. Incoming SMS and consent

Automatic detection starts disabled. MoneyNoted explains SMS access before asking for Android's RECEIVE_SMS permission. You can decline and continue using manual expense entry.

Android grants access to incoming SMS broadly, including non-bank messages. It does not provide a bank-message-only permission. MoneyNoted checks supported bank/issuer senders and payment patterns locally. Its parser ignores OTPs, personal or unrelated messages, and unsupported messages. Full SMS bodies are not saved in the ledger or uploaded by MoneyNoted.

MoneyNoted requests access to future incoming SMS, not permission to read your existing SMS inbox. It does not request permission to send SMS or access your contacts or call history. MoneyNoted does not ask for bank credentials, card PINs, CVVs or OTPs.

A local identifier derived from transaction references or message characteristics helps detect duplicates. A recorded SMS is an expense-tracking signal, not independent verification by your bank. Delayed, missing or unsupported messages can affect the records.

## 4. How records are used

Records are used to show your history, spending summaries, budgets, alerts, savings progress and amounts lent or repaid, and to apply vendor categories you have chosen. Categories, remarks and location are optional for a detected expense. A supported payment is stored before its optional popup is attempted.

MoneyNoted does not connect to your bank or payment accounts, initiate payments, provide loans, sell financial products or execute investments. Payment-method names are labels for your records.

## 5. Payment popups and notifications

Settings > Payment detection > Show payment popups controls automatic payment cards. Turning this switch off stops automatic cards; supported payments still save while SMS detection is enabled and Android delivers the messages. An explicit notification tap or the manual preview can still open a review card.

Showing cards over other apps requires Android's separate display-over-other-apps permission. Notification delivery follows Android's notification permissions and settings, independently of the popup switch. Notifications use generic text without an amount or recipient and request secret lock-screen visibility.

When MoneyNoted app lock is enabled, automatic payment cards are suppressed. Reviewing details requires opening and unlocking MoneyNoted. You can also pause automatic SMS capture or revoke its Android permission. These actions do not delete existing records.

## 6. Optional payment location

Location is optional and is never requested just because a payment SMS arrives. Tap Add current location in the expanded payment popup or transaction details to request one approximate estimate while MoneyNoted is visible. Permission is requested only after that action. The current version requests approximate foreground location, not precise or background location.

The request ends when a fresh estimate is returned, after a short timeout, or when its screen is left or closed. It is not a continuous location subscription. If permission is denied, location services are off or no fresh estimate is available, the payment remains saved without location. A request is not automatically retried in the background.

A new location is marked as user-requested and includes the time it was added. This may be later than the payment and is not proof of where the payment happened. Existing locations recorded by older versions are retained with their original provenance; they are not refreshed automatically.

You can manage location permission in Android Settings. Revoking permission stops future capture but does not remove previously saved locations. Deleting the associated record or resetting local data removes it from MoneyNoted. The old automatic-location preference is ignored by the current version.

## 7. Local storage and security

Financial transaction, planning and vendor-rule payloads are encrypted before storage in the app's private Android database using AES-GCM and keys held in Android Keystore. Vendor lookup indexes use keyed hashes. Record identifiers, receipt timestamps and sample flags remain database metadata; the entire database file is not encrypted as one unit.

Optional app lock uses Android's enrolled biometrics or device screen-lock credentials. MoneyNoted receives an authentication result and does not receive or store your fingerprint, face template or screen-lock PIN. App lock controls access through MoneyNoted's interface; it is not a claim that encryption keys require biometric authentication for every background save.

MoneyNoted excludes its private ledger from Android app backup and device-transfer mechanisms. The current version has no cloud sync or automatic cloud recovery service. Protect your device and screen lock. No storage or device security measure offers an absolute guarantee.

## 8. Sharing and external services

The current Android release does not request Internet permission and does not automatically transmit your ledger, SMS contents, vendor rules or location to the developer. It contains no advertising or analytics service, and MoneyNoted does not sell your data.

If you choose Open in Maps, MoneyNoted passes that record's coordinates to an external maps URL. If you choose Email support or Call support, Android opens an email application or dialer. Information you then send or disclose is handled by those services under their own policies.

Viewing a hosted copy of this policy contacts its hosting provider, which may process routine connection information such as an IP address and request time. The policy page itself contains no analytics scripts, tracking pixels or submission forms.

## 9. Support communications

If you contact support, the information you choose to provide, your email address or phone number, and the correspondence may be received and retained to handle the request, follow up, and meet applicable legal obligations. Email and telephone providers process those communications under their own policies. Do not send OTPs, passwords, PINs, full account/card numbers or unredacted bank messages.

For questions about or deletion of support correspondence, use the contact details in this policy. Requesting support does not give the developer access to your local ledger, and we cannot remotely erase records stored only on your phone.

## 10. Retention, deletion and your controls

MoneyNoted keeps local records until you delete them, reset MoneyNoted, clear its Android app storage or uninstall it. You can edit or delete individual transactions. Settings > Data & storage > Reset all local data removes the local ledger, planning data, vendor rules, preferences and receiver diagnostics after confirmation.

Deleting an individual transaction does not automatically forget a category learned for that vendor. Use Settings > Remembered vendors to edit, forget or clear those rules, or reset all local data. Previously saved data is retained when you merely disable detection or popups, or revoke location permission.

Uninstalling or clearing storage removes app-private records through Android's storage mechanisms. There is currently no built-in cloud backup to restore them. Deleting a record is not a guarantee of forensic erasure from device storage. MoneyNoted's deletion controls do not delete the original bank SMS from your Messages app or reverse a bank payment.

You can revoke SMS, notification, location and overlay permissions in Android Settings. Because MoneyNoted has no sign-up account, there is no server-side MoneyNoted account to close.

## 11. Browser preview

The development/browser preview uses sample records and browser localStorage, which is not encrypted. It cannot receive real SMS, collect live payment location or provide Android's system popups or biometric lock. Do not put real financial information or OTPs into that preview. This differs from the Android app's encrypted local storage.

## 12. Children and policy updates

MoneyNoted is designed for people managing their own expenses and is not directed at children. If you believe a child has provided personal information through support, contact us so that we can address it.

We will update the effective date and the policy available in MoneyNoted when these practices change. Changes involving new access, transmission or sharing will require appropriate disclosures and permissions before that functionality is enabled. The current policy is available in Settings > Privacy policy, including offline.
