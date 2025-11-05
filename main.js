import './style.css';
import {Map, View} from 'ol';
import TileLayer from 'ol/layer/Tile';
import OSM from 'ol/source/OSM';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import Feature from 'ol/Feature';
import Polygon from 'ol/geom/Polygon';
import Style from 'ol/style/Style';
import Fill from 'ol/style/Fill';
import Stroke from 'ol/style/Stroke';
import {fromLonLat} from 'ol/proj';

const map = new Map({
  target: 'map',
  layers: [
    new TileLayer({
      source: new OSM()
    })
  ],
  view: new View({
    center: [1000000, 4500000],
    zoom: 4
  })
});

// Create a simple hatch pattern as a CanvasPattern that can be used as a Fill color.
// Options: { color, lineWidth, angle (deg), spacing, backgroundColor }
function createHatchPattern({
  color = '#000000',
  lineWidth = 2,
  angle = 45,
  spacing = 32,
  backgroundColor = 'rgba(0,0,0,0)'
} = {}) {
  // Primary approach: draw a single vertical stripe in a square tile of size=spacing,
  // then rotate the pattern using CanvasPattern.setTransform so repetition is seamless.
  // Round up to the nearest power of 2 for optimal GPU performance on some platforms.
  const rawSize = Math.max(8, Math.floor(spacing));
  const size = Math.pow(2, Math.ceil(Math.log2(rawSize)));
  let canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  let ctx = canvas.getContext('2d');

  if (backgroundColor && backgroundColor !== 'transparent') {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, size, size);
  }

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  // Draw a vertical line at x=0 so no double-thickness at tile joins
  ctx.moveTo(0, -size);
  ctx.lineTo(0, size * 2);
  ctx.stroke();

  let pattern = ctx.createPattern(canvas, 'repeat');

  if (pattern && typeof pattern.setTransform === 'function') {
    // Rotate around the tile center for predictable alignment
    const m = new DOMMatrix();
    m.translateSelf(size / 2, size / 2);
    m.rotateSelf(angle);
    m.translateSelf(-size / 2, -size / 2);
    pattern.setTransform(m);
    return pattern;
  }

  // Fallback (older browsers): draw rotated parallel lines directly in a larger tile
  const rawFallbackSize = Math.max(64, size * 6);
  const fallbackSize = Math.pow(2, Math.ceil(Math.log2(rawFallbackSize)));
  canvas = document.createElement('canvas');
  canvas.width = fallbackSize;
  canvas.height = fallbackSize;
  ctx = canvas.getContext('2d');

  if (backgroundColor && backgroundColor !== 'transparent') {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, fallbackSize, fallbackSize);
  }

  ctx.save();
  ctx.translate(fallbackSize / 2, fallbackSize / 2);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'butt';
  const halfDiag = Math.sqrt(2) * fallbackSize;
  for (let x = -halfDiag; x <= halfDiag; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, -halfDiag);
    ctx.lineTo(x, halfDiag);
    ctx.stroke();
  }
  ctx.restore();

  pattern = ctx.createPattern(canvas, 'repeat');
  return pattern;
}

// Two example polygons (in lon/lat), converted to the map projection (EPSG:3857)
const poly1 = new Feature(
  new Polygon([
    [
      fromLonLat([-10, 35]),
      fromLonLat([0, 35]),
      fromLonLat([0, 45]),
      fromLonLat([-10, 45]),
      fromLonLat([-10, 35])
    ]
  ])
);

const poly2 = new Feature(
  new Polygon([
    [
      fromLonLat([10, 30]),
      fromLonLat([25, 30]),
      fromLonLat([25, 42]),
      fromLonLat([10, 42]),
      fromLonLat([10, 30])
    ]
  ])
);

// Different hatch styles for each polygon
const hatch1 = createHatchPattern({ color: '#d32f2f', lineWidth: 8, angle: 30, spacing: 64 });
const hatch2 = createHatchPattern({ color: '#1565c0', lineWidth: 10, angle: 120, spacing: 64 });

poly1.setStyle(
  new Style({
    fill: new Fill({ color: hatch1 }),
    stroke: new Stroke({ color: '#d32f2f', width: 1 })
  })
);

poly2.setStyle(
  new Style({
    fill: new Fill({ color: hatch2 }),
    stroke: new Stroke({ color: '#1565c0', width: 1 })
  })
);

const vector = new VectorLayer({
  source: new VectorSource({ features: [poly1, poly2] })
});

map.addLayer(vector);

// Wire up controls to update hatch patterns dynamically
function updateHatch(polyNum) {
  const angleInput = document.getElementById(`angle${polyNum}`);
  const spacingSelect = document.getElementById(`spacing${polyNum}`);
  const lineWidthInput = document.getElementById(`lineWidth${polyNum}`);
  const colorInput = document.getElementById(`color${polyNum}`);
  const angleValue = document.getElementById(`angle${polyNum}-value`);
  const lineWidthValue = document.getElementById(`lineWidth${polyNum}-value`);

  const angle = parseFloat(angleInput.value);
  const spacing = parseFloat(spacingSelect.value);
  const lineWidth = parseFloat(lineWidthInput.value);
  const color = colorInput.value;

  angleValue.textContent = `${angle}°`;
  lineWidthValue.textContent = lineWidth;

  const pattern = createHatchPattern({ color, lineWidth, angle, spacing });
  const poly = polyNum === 1 ? poly1 : poly2;
  poly.setStyle(
    new Style({
      fill: new Fill({ color: pattern }),
      stroke: new Stroke({ color, width: 1 })
    })
  );
  // Trigger re-render
  poly.changed();
}

// Initialize value displays and attach listeners
for (const polyNum of [1, 2]) {
  const angleInput = document.getElementById(`angle${polyNum}`);
  const spacingSelect = document.getElementById(`spacing${polyNum}`);
  const lineWidthInput = document.getElementById(`lineWidth${polyNum}`);
  const colorInput = document.getElementById(`color${polyNum}`);

  angleInput.addEventListener('input', () => updateHatch(polyNum));
  spacingSelect.addEventListener('change', () => updateHatch(polyNum));
  lineWidthInput.addEventListener('input', () => updateHatch(polyNum));
  colorInput.addEventListener('input', () => updateHatch(polyNum));

  // Initialize displays
  document.getElementById(`angle${polyNum}-value`).textContent = `${angleInput.value}°`;
  document.getElementById(`lineWidth${polyNum}-value`).textContent = lineWidthInput.value;
}
