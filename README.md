# GeoQuiz

Learn the world's countries and flags by finding them on a map.

```
npm install
npm run dev      # play locally
npm test         # quiz logic and data checks
npm run build    # static site in dist/
npm run data     # regenerate src/countries.json
```

Regions follow the UN grouping, with the Americas split into North (including Central America and the
Caribbean) and South. Borders come from Natural Earth via `world-atlas`, flags from `flag-icons`, and
names from `world-countries`.
