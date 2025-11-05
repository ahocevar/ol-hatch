# OpenLayers + Vite

This example demonstrates how the `ol` package can be used with [Vite](https://vitejs.dev/).

To get started, run the following (requires Node 14+):

    npx create-ol-app my-app --template vite

Then change into your new `my-app` directory and start a development server (available at http://localhost:5173):

    cd my-app
    npm start

To generate a build ready for production:

    npm run build

Then deploy the contents of the `dist` directory to your server.  You can also run `npm run serve` to serve the results of the `dist` directory for preview.


## Seamless hatch fills (CanvasPattern)

This app demonstrates hatch-filled polygons using a repeated canvas pattern. To make hatch lines seamless (no gaps or misaligned seams), follow these criteria:

- Draw a minimal tile and rotate the pattern, not the artwork on the tile.
  - Create a square tile whose width equals the perpendicular distance between adjacent hatch lines (call this spacing).
  - For optimal performance, round the tile size up to the nearest power of 2 (e.g., 32, 64, 128). This helps with GPU texture caching on some platforms.
  - Draw a single vertical stripe at x = 0 only (avoid duplicating that stripe at x = tileSize to prevent double-thickness on seams).
  - Create the pattern and rotate it using `CanvasPattern.setTransform` so the repetition lattice rotates with your desired hatch angle.- Angle (θ): any angle works when you rotate the pattern via `setTransform`.
    - The hatch angle is applied to the pattern’s repetition grid, keeping edges aligned regardless of θ.

- Distance (spacing): the tile size should equal the perpendicular distance between lines.
    - Spacing is invariant under rotation; the stripe-to-stripe gap stays equal to the tile width.
    - For crisp rendering, prefer integer pixel values; even numbers often look better with anti-aliasing.

- Offset (phase): shift the hatch without breaking seamlessness by translating the pattern transform.
    - General shift in screen/map pixels: add a final `translateSelf(dx, dy)` to the pattern’s transform.
    - Shift specifically perpendicular to the hatch lines by d pixels: translate in pattern space before rotation, e.g. add `translateSelf(d, 0)` just after translating to the center and before `rotateSelf(θ)`.

Example (as used in `main.js`):

```js
const rawSize = spacing; // desired spacing
const size = Math.pow(2, Math.ceil(Math.log2(rawSize))); // round up to nearest power of 2
const canvas = document.createElement('canvas');
canvas.width = size;
canvas.height = size;
const ctx = canvas.getContext('2d');

// Draw one vertical stripe at x=0
ctx.strokeStyle = color;
ctx.lineWidth = lineWidth;
ctx.beginPath();
ctx.moveTo(0, -size);
ctx.lineTo(0, size * 2);
ctx.stroke();

const pattern = ctx.createPattern(canvas, 'repeat');
if (pattern && pattern.setTransform) {
    const m = new DOMMatrix();
    m.translateSelf(size / 2, size / 2);
    // Optional: shift perpendicular to the lines by `d` pixels in pattern space
    // m.translateSelf(d, 0);
    m.rotateSelf(angle); // degrees
    m.translateSelf(-size / 2, -size / 2);
    // Optional: general on-screen shift
    // m.translateSelf(dx, dy);
    pattern.setTransform(m);
}
```

Fallback (when `setTransform` is unavailable): draw multiple parallel lines in a rotated context into a larger tile and then repeat it. To keep seams clean:

- Start the line family so there is exactly one line at the seam (e.g., include a line at the left boundary but not at the right),
- Use generous tile sizes and draw beyond the bounds to cover corners,
- Prefer even integer `spacing` and `lineWidth`, and consider `devicePixelRatio` to avoid sub-pixel flicker.
