# MoneyNoted 0.4.0 · Midnight Navy

Implements the approved tonal-navy concepts without changing stored financial
records or category IDs. Dark surfaces use #081322 for the page, #14283F for
ordinary cards, #1B324C for raised controls, and #8EB5FF for primary actions.
Home income/expense, budgets, funds and recent activity use distinct related
navy shades. Broad low-opacity SVG ambience and surface highlights add depth
without bitmap assets or continuous animation. Light and System modes remain.

Home retains today's spend, monthly Income/Expense, monthly budgets, two-layer
expandable funds, and lower recent activity. The large coin illustration is
removed and spacing is reduced. Financial figures remain actual ledger values.

History has compact search and payment-method controls, a single selected total,
date grouping, and an accessible Filters & sort sheet with a fixed Show results
action. All-date, date-range, type, custom category, card subtype and sorting
behaviour remain available. Drill-downs apply their filters without opening the
sheet automatically. Bank-transfer and separate card-method totals remain.

Analytics has denser spacing, a smaller category donut, and a light View payments
action. Its dates and method filters still operate on real data, including the
requested full-baseline-month versus target-month-to-date comparison.

Manual entry puts amount, category and method before optional recipient/remarks.
Expense/Income shortcuts retain a More menu for lending and own transfers. Date,
time, currency provenance and explicit merchant-learning behaviour are retained.
Settings uses a compact profile and tonal groups, with gear/chart navigation icons.
Savings goals appear before the monthly surplus panel; each goal opens its own
editor and contributions, and monthly savings targets/history remain available.

Native Android popup gradients and launch colours use the same navy family. The
compact-first gesture, 5/10-second deadlines, optional location, durable Save,
green manual acknowledgement, failure retry and isolated popup task are retained.

No package ID, database schema, keystore alias, bank template or backup format is
changed by this release. Browser checks cover the new sheet workflow and include
month-boundary sample-data expectations instead of assuming the previous month
is empty. Native checks use the isolated synthetic AOSP emulator only.
