/* global console */
import fs from 'node:fs/promises';
import { feature } from 'topojson-client';
const world = JSON.parse(
  await fs.readFile('node_modules/world-atlas/land-110m.json', 'utf8'),
);
const land = feature(world, world.objects.land);
const xy = ([lon, lat]) => [(lon + 180) * 2, (90 - lat) * 2];
// Unwrap each ring before projecting. Otherwise a crossing of 180° draws
// a horizontal chord through every continent on the map.
function ring(points) {
  let previous = points[0][0];
  const coords = points.map(([lon, lat]) => {
    while (lon - previous > 180) lon -= 360;
    while (lon - previous < -180) lon += 360;
    previous = lon;
    return xy([lon, lat]);
  });
  if (Math.abs(previous - points[0][0]) > 180) {
    if (!points.every(([, lat]) => lat < 0)) throw Error('Unexpected polar ring');
    coords.push(xy([previous, -90]), [coords[0][0], 360]);
  }
  return [-720, 0, 720]
    .filter((offset) => coords.some(([x]) => x + offset >= 0 && x + offset <= 720))
    .map(
      (offset) =>
        coords
          .map(
            ([x, y], i) =>
              (i ? 'L' : 'M') + (x + offset).toFixed(2) + ',' + y.toFixed(2),
          )
          .join('') + 'Z',
    )
    .join('');
}
const geometries =
  land.type === 'FeatureCollection'
    ? land.features.map((f) => f.geometry)
    : [land.geometry];
const polygons = geometries.flatMap((g) =>
  g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates],
);
const d = polygons.flatMap((p) => p.map(ring)).join(' ');
await fs.writeFile(
  'public/atlas/land.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 360"><path d="${d}" fill="#617e78" fill-rule="evenodd"/></svg>`,
);
console.log(
  'Natural Earth land, world-atlas 110m. Public domain coastline; no political borders.',
);
