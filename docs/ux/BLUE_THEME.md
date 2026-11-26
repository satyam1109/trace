# Blue theme — 0.2.9 / build 21

The reference-inspired treatment retains MoneyNoted's layout, local ledger and flows.
It uses ocean blue rather than warm paper/charcoal, with 18 px section corners,
12 px controls and 20 px modal top corners. Circular avatars and chart segments
keep their circular geometry. Light, Dark and System remain saved preferences.

## Surfaces

- Home's Today card has a subtle blue gradient and high-contrast white text.
  The gradient uses the existing native SVG package and a matching web adapter;
  it adds no image assets, network requests or continuous animation.
- Monthly Income and Expense are separate blue cards in one row, stacking for
  large text or narrow screens. Budget and recent activity have their own blues.
- Savings funds cycle through three blue shades, showing two collapsed layers.
  The same expansion animation, privacy masking, goal navigation and editing stay.
- History retains payment-day headings and places entries on rounded blue surfaces.
- Analytics and Settings inherit the shared palette. Chart category colors still
  distinguish categories. Appearance thumbnails preview the actual blue palettes.
- Browser and native Android payment popups use matching blue surfaces and 18 px
  corners. Entrance/expand animations, five/ten-second timers, transparent hosting,
  app-lock handling, persistence and discard confirmation remain unchanged.

Shared tokens live in src/ui/theme.tsx. Legacy demo colors and Android resources
also use blues; PaymentPromptActivity maps native popup colors to each preference.
No new permission, schema, dependency or backend is needed.

## Verification

The browser suite covers Light and Dark surfaces/corners, funds navigation,
popup autosave and all previous history/analytics/settings flows. TypeScript,
web and Android release builds must pass. Native popup checks run only on the
isolated TraceMoneyMVP emulator, with synthetic payments.

## Frosted finish

GlassSurface supplies the shared translucent tint, top-edge border, static
reflection and shadow. GlassPressable applies it to colored sections only, so
text links and individual list rows remain light. GlassPanel shares it with
History groups, Analytics charts, Settings groups, planning cards and the floating
bottom navigation. Contents retain full opacity and all decoration ignores touch
and accessibility focus. A static ambient blue wash adds subtle background depth.

Web uses bounded CSS backdrop filtering and an opaque reduced-transparency
fallback. React Native uses static SVG reflections and tints without a new blur
dependency or continuous animation. The native Android payment dialog retains
its bounded platform window blur, uses a slightly more translucent blue gradient,
and returns to an opaque background when window blur is disabled or unsupported.
The browser payment sample follows the same tint, reflection and fallback.
