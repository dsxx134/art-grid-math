# art-grid-math

Zero-dependency JavaScript (UMD) math library for proportion drawing grids, physical canvas/wall scaling (`cm`, `in`, `m`, `ft`), center-crop aspect matching, spreadsheet-style cell coordinates (`A1`, `B2`, `AA1`), and multi-page A4 / US Letter tiled poster sheet estimation.

Powers the browser-local drawing & mural workspace at [GridForArt](https://gridforart.com/) ([Mural Grid Maker](https://gridforart.com/mural-grid-maker/)).

## Why this exists

When scaling a reference photo onto a physical canvas or wall, two math errors ruin proportions fast:

1. **Non-square cells** — forcing arbitrary rows and columns onto an unmatched aspect ratio silently stretches circles into ovals.
2. **Printable margin drift** — dividing a 4m × 3m mural by raw A4 sheet size (`21 × 29.7 cm`) ignores printer margins and cuts off edges when taping tiles together.

`art-grid-math` isolates the pure math (zero DOM dependencies) so both browser HTML5 Canvas apps and Node test suites share identical calculations.

## Quick Example

```js
import GridMath from "./index.js";

// 1. Convert physical wall dimensions (4m x 3m) to cm
const wallW = GridMath.toCm(4, "m"); // 400
const wallH = GridMath.toCm(3, "m"); // 300

// 2. Lock square cells for a 4:3 physical wall with 8 columns
const dims = GridMath.computeGridDimensions(
  { cols: 8, keepSquare: true, gridMode: "square", unit: "m", physWidth: 4, physHeight: 3 },
  1600,
  1200
);
// => { cols: 8, rows: 6, cellPhysW: 0.5, cellPhysH: 0.5, ... }

// 3. Estimate tiled A4 sheets needed for a 120cm x 90cm mural section
const tiles = GridMath.estimateTiledSheets(120, 90, "cm", "a4");
// => { sheetsX: 7, sheetsY: 4, totalSheets: 28, ... }

// 4. Generate column labels beyond Z
GridMath.colToLetters(0);  // "A"
GridMath.colToLetters(26); // "AA"
```

## Run Tests

```bash
node --test test.mjs
```

## Live Interactive Demo

Try the full interactive HTML5 Canvas studio (runs 100% locally in your browser with zero image uploads):
- [GridForArt Online Grid Studio](https://gridforart.com/)
- [Mural Wall Scale Grid Maker](https://gridforart.com/mural-grid-maker/)
- [Canvas Size & Grid Calculator](https://gridforart.com/canvas-size-grid-calculator/)

## License

MIT
