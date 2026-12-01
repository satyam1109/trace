# MoneyNoted 0.3.5 · category and popup refresh

Carbon + Cobalt remains the theme. Nine built-in expense categories now have
distinct shallow 3D vector illustrations: bowl/cutlery, basket, shirt, car, pill,
receipt, TV, question tag and three dots. No new expense category was added.

`src/components/category-art.json` is the shared artwork source. The two
CategoryIcon renderers serve React Native and browser previews. Run
`npm run generate:icons` to generate Android vector drawables; Gradle also runs
the generator before builds. `npm test` checks that the generated files agree.
Custom categories can use the new symbols; older saved icon values keep working
through the outline fallback. Navigation and action icons remain simple outlines.

The native payment popup and browser sample both place category selection before
remarks. Unknown vendors get quick category shortcuts; known vendors retain their
remembered selection. Category learning still requires explicit manual selection.
Edit and Discard have 12dp horizontal separation; Save is visually distinct.
SMS persistence, five-second initial dismissal, ten-second idle extension,
discard confirmation and the independent popup task are retained.

Typography now uses the platform sans-serif family for headings and figures.
The Home hero is shorter, medium corners remain, and outlines are quieter.
Decorative hero artwork is omitted for longer amounts. A contextual link in
Recent activity opens the selected month's uncategorised expenses; hidden amounts
also hide this count. Savings stacks and the graph-free Home layout remain.

No database schema, encryption keys, package ID, storage keys or bank parser
templates changed in this refresh.
