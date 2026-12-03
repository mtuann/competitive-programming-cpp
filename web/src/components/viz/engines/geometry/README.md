# geometry engine

`Plane.svelte` is a 2D plane primitive (equal scale, y up, auto-fit, grid + axes) and the stepper
(`GeometryEngine`) plays geometry algorithms on it.

## Components

| Component | Use |
| --- | --- |
| `Plane.svelte` | draws a `Scene` (`scene`, `lang`, `maxWidth` = 440); pure SVG, fine in MDX without `client:` |
| `GeometryView.svelte` | one `GeoFrame`: plane next to chip panels, counters, legend |
| `GeometryEngine.svelte` | interactive: `demo`, `lang`, `input?`, `readonly?` |
| `GeometryFrame.svelte` | static step, **no `client:`**: `demo`, `lang`, `step` (index, negative from the end, or `'last'`; default `-1`), `input`, `bare` |
| `GeometryDemo.svelte` | `name` + `lang` wrapper over `demos/index.ts` |

## Scene (`types.ts`)

```ts
type Pt = [number, number];
interface Scene {
  points?: { at: Pt; label?; mark?; dir?: 'n'|'s'|'e'|'w'|'ne'|'nw'|'se'|'sw' }[];
  segments?: { a; b; mark?; label?; dashed?; arrow? }[];
  rays?: { from; through; mark?; label?; dashed? }[];          // clipped to the view
  polygons?: { pts; mark?; label?; open?; fill? }[];           // filled, semi-transparent
  circles?: { c; r; mark?; fill? }[];
  halfPlanes?: { a; b; mark?; label? }[];                      // LEFT of a -> b, shaded
  triangles?: { a; b; c; mark?; label? }[];                    // signed area: + green, − red, 0 grey
  view?: { x: [lo, hi]; y: [lo, hi] }; grid?: boolean; axes?: boolean; title?: string;
}
interface GeoFrame { scene: Scene; panels?: Panel[]; stats?: Stat[]; legend?: LegendItem[] }
```

Exact integer helpers: `orient(a, b, c)` (= cross(b − a, c − a)), `sign`, `onSegment`,
`segmentsIntersect`, `isSimplePolygon`; view helpers `fitView`, `clipLine`, `clipHalfPlane`.
Point input helpers in `demos/points.ts` (`parsePoints`, `fmtPts`, `randPt`, `randomStarPolygon`).

## Writing a demo

```ts
import type { EngineDemo } from '~/components/viz/kit/stepper/demo';
import { geoErrors } from '~/components/viz/engines/geometry/labels';
import { orient, type GeoFrame, type Pt } from '~/components/viz/engines/geometry/types';
import { fmtPts, parsePoints, randPt } from '~/components/viz/engines/geometry/demos/points';

export const turnsDemo: EngineDemo<Pt[], GeoFrame> = {
  id: 'turns', code: 'long long c = cross(b - a, p - b);', errors: geoErrors,
  messages: { en: { t: 'Turn at {i}: cross = {c}.' }, vi: { t: 'Tại {i}: cross = {c}.' } },
  fields: [{ key: 'p', label: { en: 'Polyline', vi: 'Đường gấp khúc' } }],
  example: [[0, 0], [3, 1], [4, 4], [1, 5]], random: (r) => [randPt(r), randPt(r), randPt(r), randPt(r)],
  format: (p) => ({ p: fmtPts(p) }), parse: (raw) => parsePoints(raw.p, 3, 10),
  *run(p) {
    for (let i = 1; i + 1 < p.length; i++) {
      const c = orient(p[i - 1], p[i], p[i + 1]);
      yield { line: 1, msg: 't', vars: { i, c }, state: { scene: {
        polygons: [{ pts: p, open: true }],
        triangles: [{ a: p[i - 1], b: p[i], c: p[i + 1] }],
        points: p.map((at, k) => ({ at, label: `${k}`, mark: k === i ? 'active' : undefined })) } } };
    }
  },
};
```

## Demos (`demos/`)

`convex-hull` (Andrew's monotone chain; lower/upper stack panels; signed triangle and cross value per
check), `segment-intersection` (the four orientations with the half-plane left of each directed segment,
collinear on-segment checks, intersection point), `shoelace` (triangle O, p_i, p_j per edge coloured by
sign, accumulating term chips), `point-in-polygon` (ray to the right, half-open crossing rule, crossing
points). Code panels are the functions from `templates/geometry/`.

## Do / don't

- Do use integer coordinates in −9..9 for inputs: exact cross products, readable grid.
- Do pass a fixed `view` when consecutive frames should not re-fit (e.g. a point moving off the edge).
- Do let `triangles` colour themselves by orientation; it teaches the sign of the cross product.
- Don't draw more than ~3 marks plus the neutral polygon in a frame.
- Don't use floating results in messages without rounding (`toFixed(2)`).

Shell: `kit/stepper/DemoPlayer.svelte` (field editor, Run / Random / Example, share link `#<id>=<field1>~...~<step>`) and `kit/stepper/DemoFigure.svelte` (static frame). Chip panels and counters are `kit/Chips.svelte` / `kit/Stats.svelte`.
