# Weather App: the pages

React 18 with Vite. How to run it is in the [README of the project](../README.md#3-frontend).

- `src/pages` has one file per page, `src/components` their parts, `src/lib` everything that computes without drawing.
- `src/lib` is tested with `npm test`; `npm run lint` checks the rest.
- `VITE_DEMO=true npm run build` builds the public demo: guest accounts instead of registration.
- `API_TARGET=http://127.0.0.1:8001 npm run dev` sends `/api` to another port than 8000.
- No script may stand inside `index.html`: the security headers of the demo refuse it. The theme is set by `public/theme.js`.
