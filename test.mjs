import test from "node:test";
import assert from "node:assert/strict";
import GridMath from "./index.js";

test("converts cm, in, m, ft cleanly", () => {
  assert.equal(GridMath.toCm(1, "in"), 2.54);
  assert.equal(GridMath.toCm(4, "m"), 400);
  assert.ok(Math.abs(GridMath.convertUnit(30.48, "cm", "ft") - 1) < 1e-6);
});

test("locks square grid cells to match physical wall proportions", () => {
  const res = GridMath.computeGridDimensions(
    { cols: 8, rows: 20, keepSquare: true, gridMode: "square", unit: "m", physWidth: 4, physHeight: 3 },
    1600,
    1200
  );
  assert.equal(res.cols, 8);
  assert.equal(res.rows, 6);
  assert.ok(Math.abs(res.cellPhysW - 0.5) < 1e-6);
  assert.ok(Math.abs(res.cellPhysH - 0.5) < 1e-6);
});

test("computes center-crop for 4:5 portrait target from 16:9 source", () => {
  const crop = GridMath.computeEffectiveCrop({ aspectCrop: "4:5" }, 1920, 1080);
  assert.equal(crop.cropH, 1080);
  assert.equal(crop.cropW, 864);
  assert.equal(crop.sx, 528);
  assert.equal(crop.sy, 0);
});

test("generates multi-letter spreadsheet column labels", () => {
  assert.equal(GridMath.colToLetters(0), "A");
  assert.equal(GridMath.colToLetters(25), "Z");
  assert.equal(GridMath.colToLetters(26), "AA");
});
