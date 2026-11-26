# Carbon + Cobalt — 0.3.0 / build 22

This applies the selected color/style direction to the existing product. It does
not introduce the separate four-tab navigation or other unapproved flow changes
from the design explorations. Existing budgets, savings, lending, category rules,
permissions and financial calculations retain their current behavior.

## Visual treatment

- Dark canvas #11141A, matte panel #1E242F, primary text #F0F4FC and secondary
  text #BBC6D8. Cobalt #ACC2FF identifies actions and active states. Blue-tinted
  panels #273349 mark budgets without implying a bank balance. No green backdrop.
- The Today card uses #293D68 → #203151 → #172136. SilverStack is an original,
  static SVG detail that needs no image file, dependency or network permission.
  Its decorative subtree is hidden from assistive technology. It disappears for
  hidden amounts, narrow screens, large system text or long amounts so figures
  take priority. Figures remain native text and scale down when necessary.
- Page titles and large rupee amounts use an on-device serif; list rows and forms
  use the platform sans-serif. MoneyNoted branding stays in sans-serif.
- Keep 18 px section corners and existing route/fund/popup animations. Primary
  form buttons have a restrained raised edge and compress on touch. Data remains
  fully opaque and legible. App cards use solid fills and small static highlights.
- Only the payment popup retains bounded frost/blur and its opaque fallback.
  Both browser and native popup follow the same light/dark preference and palette,
  including Android category and discard dialogs.

Light uses a neutral porcelain background #F5F7FC and cobalt #2352C5. Appearance
thumbnails derive from shared theme tokens. New ledgers start dark; explicit
stored preferences (including System) are preserved, with no preference migration
or forced overwrite. Native popup fallback also defaults dark when no theme is
stored, matching the React Native interface.

## Verification

Focused browser checks cover both palettes, all Analytics tabs and Settings,
privacy hiding, the responsive illustration, explicit System selection after
reload, popup timing and reduced-transparency fallback. The existing browser suite
covers transaction CRUD, date-grouped History, comparisons, filters, budgets,
goals, vendor memory and popup persistence. Release and test APK builds plus
native parser unit tests must pass. Emulator-only popup checks verify the actual
transparent Android host, five/ten-second timing, edits, discard and blur fallback.
Goal navigation/contribution checks use the real React Native UI and encrypted
Room repository, restoring synthetic test state afterward. Physical-device
acceptance and installation are separate from these checks.

No SMS parser, database schema, app permissions, signing key or backend changes.
