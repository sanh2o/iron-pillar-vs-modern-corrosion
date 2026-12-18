import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaults, iso9223FirstYearUm, isoCategory, depthLossMm, evaluateEnv } from '../web/js/model.js';

const data = JSON.parse(readFileSync(new URL('../web/data/study.json', import.meta.url)));

test('1. Dataset loads all 5 Indian atmospheric environments with real IMD climate metrics', () => {
  assert.equal(data.environments.length, 5);
  for (const e of data.environments) {
    assert.ok(e.rain_mm_yr > 300 && e.temp_c > 20, e.id);
  }
});

test('2. Delhi Mehrauli 1600-year Iron Pillar loss stays tiny vs modern mild steel', () => {
  const delhi = data.environments.find((e) => e.id === 'delhi_mehrauli');
  const r = evaluateEnv(delhi, {});
  assert.ok(r.lossHorizonPillarMm < 1.5, `pillar loss=${r.lossHorizonPillarMm} mm`);
  assert.ok(r.lossHorizonModernMm > r.lossHorizonPillarMm * 5);
  assert.ok(r.pillarRemainingRadiusPct > 99.0);
});

test('3. Konark & Mumbai coastal chloride spray cause far faster loss than inland Delhi', () => {
  const delhi = evaluateEnv(data.environments.find((e) => e.id === 'delhi_mehrauli'), {});
  const konark = evaluateEnv(data.environments.find((e) => e.id === 'konark_coast'), {});
  const mumbai = evaluateEnv(data.environments.find((e) => e.id === 'mumbai_coast'), {});
  assert.ok(konark.loss100YrPillarMm > delhi.loss100YrPillarMm * 10);
  assert.ok(mumbai.loss100YrModernMm > delhi.loss100YrModernMm * 5);
});

test('4. ISO 9223 first-year rate rises monotonically with SO2 concentration', () => {
  const a = iso9223FirstYearUm(4, 3, 55, 25);
  const b = iso9223FirstYearUm(25, 3, 55, 25);
  const c = iso9223FirstYearUm(80, 3, 55, 25);
  assert.ok(a < b && b < c);
});

test('5. ISO 9223 first-year rate rises monotonically with chloride deposition', () => {
  const a = iso9223FirstYearUm(15, 3, 70, 26);
  const b = iso9223FirstYearUm(15, 100, 70, 26);
  const c = iso9223FirstYearUm(15, 260, 70, 26);
  assert.ok(a < b && b < c);
});

test('6. ISO corrosivity category classifies C1 through CX properly', () => {
  assert.equal(isoCategory(1.0), 'C1');
  assert.equal(isoCategory(15), 'C2');
  assert.equal(isoCategory(65), 'C4');
  assert.equal(isoCategory(140), 'C5');
  assert.equal(isoCategory(260), 'CX');
});

test('7. Raising phosphorus from 0.02% to 0.25% slashes inland corrosion depth', () => {
  const r1 = iso9223FirstYearUm(18, 3, 54, 25.2);
  const mild = depthLossMm(r1, 500, 0.02, 3);
  const highP = depthLossMm(r1, 500, 0.25, 3);
  assert.ok(highP < mild * 0.25);
});

test('8. High chloride diminishes the relative protective advantage of phosphorus', () => {
  const d = evaluateEnv(data.environments.find((e) => e.id === 'delhi_mehrauli'), {});
  const k = evaluateEnv(data.environments.find((e) => e.id === 'konark_coast'), {});
  assert.ok(d.protectionRatioX > k.protectionRatioX);
});

test('9. Longer exposure duration increases cumulative metal loss monotonically', () => {
  const mum = data.environments.find((e) => e.id === 'mumbai_coast');
  const y10 = evaluateEnv(mum, { years: 10 });
  const y100 = evaluateEnv(mum, { years: 100 });
  const y500 = evaluateEnv(mum, { years: 500 });
  assert.ok(y10.lossHorizonModernMm < y100.lossHorizonModernMm && y100.lossHorizonModernMm < y500.lossHorizonModernMm);
});

test('10. Higher relative humidity accelerates ISO 9223 first-year corrosion rate', () => {
  const dry = iso9223FirstYearUm(20, 50, 40, 26);
  const wet = iso9223FirstYearUm(20, 50, 85, 26);
  assert.ok(wet > dry);
});

test('11. Jamshedpur industrial belt shows higher SO2-driven rate than inland Delhi', () => {
  const d = evaluateEnv(data.environments.find((e) => e.id === 'delhi_mehrauli'), {});
  const j = evaluateEnv(data.environments.find((e) => e.id === 'jamshedpur_ind'), {});
  assert.ok(j.firstYearModernUm > d.firstYearModernUm);
});

test('12. Remaining pillar radius stays clamped within [0, 100]%', () => {
  const k = evaluateEnv(data.environments.find((e) => e.id === 'konark_coast'), { years: 2000 });
  assert.ok(k.modernRemainingRadiusPct >= 0 && k.modernRemainingRadiusPct <= 100);
});
