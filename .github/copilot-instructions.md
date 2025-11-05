# Copilot instructions for this repository

This repo is a minimal Vite + OpenLayers single-page app. The entry `index.html` mounts a full-viewport div with id="map" and loads `main.js`, which constructs an OpenLayers `Map` with an OSM base layer. CSS from the `ol` package is imported in `style.css`.

## Build, run, and debug
- Dev server: `npm start` (Vite, default at http://localhost:5173). Hot reload is enabled.
- Production build: `npm run build` → outputs to `dist/` with source maps enabled (`vite.config.js`).
- Preview built output: `npm run serve`.
- Node version: Vite 7 generally requires Node 18+. The README mentions Node 14+ but that’s outdated relative to the current `vite` devDependency.

## Key files and their roles
- `index.html` — Vite entry. Includes `<div id="map"></div>` and loads `./main.js` as a module.
- `main.js` — App bootstrap. Imports CSS side-effect (`./style.css`), creates `Map` and `View`, adds an OSM `TileLayer`.
- `style.css` — Imports `node_modules/ol/ol.css` and sets the map container (id="map") to fill the viewport.
- `vite.config.js` — Currently enables source maps for easier debugging.
- `package.json` — Scripts (`start`, `build`, `serve`) and dependencies (`ol`).
- `readme.md` — Quickstart for OpenLayers + Vite; build steps; note version mismatch re: Node.

## Architectural patterns and conventions
- ESM-first: use explicit module imports from `ol/*` (e.g., `import {Map, View} from 'ol';`, `import TileLayer from 'ol/layer/Tile';`). Avoid CommonJS/dynamic `require`.
- Single map instance mounted to the container with id="map". Keep the container ID stable unless you also update `main.js`.
- Default projection is EPSG:3857. When working with lon/lat inputs, convert via `fromLonLat([lon, lat])`.
- CSS is imported once at app entry (`./style.css`), which itself imports `ol.css`. Keep map sizing styles in `style.css`.
- Vite treats `index.html` as the entry. If you relocate files, adjust script paths accordingly.

## Common extension examples
- Add a vector layer with a point:
  ```js
  import VectorLayer from 'ol/layer/Vector';
  import VectorSource from 'ol/source/Vector';
  import Feature from 'ol/Feature';
  import Point from 'ol/geom/Point';
  import {fromLonLat} from 'ol/proj';

  const point = new Feature(new Point(fromLonLat([7.4474, 46.9480]))); // Bern, CH
  const vector = new VectorLayer({ source: new VectorSource({ features: [point] }) });
  map.addLayer(vector);
  ```
- Handle map clicks:
  ```js
  map.on('singleclick', (evt) => {
    const coord = evt.coordinate; // in EPSG:3857
    console.log('Clicked at', coord);
  });
  ```

## Integration notes
- External dependencies: `ol` (OpenLayers) for mapping; OSM tiles are fetched over the network by default.
- Deploying under a subpath? Set `base: '/your-subpath/'` in `vite.config.js` to ensure assets resolve correctly.

## Expectations for AI changes
- Keep imports tree-shakeable and module-safe (no global OL builds).
- Preserve the fullscreen layout of the map container (id="map") unless requirements state otherwise.
- When adding geographic inputs, use `fromLonLat` and be explicit about projections.
- Update `readme.md` if you change scripts or runtime assumptions (e.g., Node version, ports).
