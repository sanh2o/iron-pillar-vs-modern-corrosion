// ISO 9223:2012 Atmospheric Corrosion & Delhi Iron Pillar High-P Passivation Kinetics

export const DEFAULTS = {
  years: 1600,
  phosphorus_pct: 0.25,     // Gupta-era wrought iron = 0.25% P vs modern mild steel 0.02% P
  so2_ug_m3: 18,
  chloride_mg_m2_d: 3,
  rh_pct: 54,
  temp_c: 25.2,
  pillar_radius_mm: 208,    // 416 mm base diameter
};

export const PARAMS = {
  years: [1600, 10, 2000, 10, 'yr', 'Exposure duration', 'input', 'Cumulative atmospheric exposure time (1,600 yr ≈ Gupta era)'],
  phosphorus_pct: [0.25, 0.01, 0.40, 0.01, '% P', 'Phosphorus content', 'physics', 'Controls protective misawite / FePO₄·H₂O passivation (0.02% mild steel vs 0.25% pillar)'],
  so2_ug_m3: [18, 1, 100, 1, 'µg/m³', 'Ambient SO₂', 'input', 'Atmospheric sulfur dioxide (pre-industrial ~4 vs industrial 68 µg/m³)'],
  chloride_mg_m2_d: [3, 1, 320, 5, 'mg/m²·d', 'Marine chloride spray', 'input', 'Salt aerosol deposition (inland Delhi 3 vs Konark 260 mg/m²·d)'],
  rh_pct: [54, 30, 90, 1, '%', 'Mean relative humidity', 'physics', 'Governs surface wetness film thickness'],
  temp_c: [25.2, 10, 32, 0.5, '°C', 'Mean annual temperature', 'physics', 'IMD 10-yr annual mean temperature'],
};

export function defaults() {
  return { ...DEFAULTS };
}

export function iso9223FirstYearUm(so2, cl, rh, T) {
  const fSt = T <= 10 ? 0.150 * (T - 10) : -0.054 * (T - 10);
  const so2Term = 1.77 * Math.pow(Math.max(0.5, so2), 0.52) * Math.exp(0.020 * rh + fSt);
  const clTerm = 0.102 * Math.pow(Math.max(0.5, cl), 0.62) * Math.exp(0.033 * rh + 0.040 * T);
  return so2Term + clTerm;
}

export function isoCategory(umYr) {
  if (umYr <= 1.3) return 'C1';
  if (umYr <= 25) return 'C2';
  if (umYr <= 50) return 'C3';
  if (umYr <= 80) return 'C4';
  if (umYr <= 200) return 'C5';
  return 'CX';
}

export function depthLossMm(r1Um, years, phosphorusPct, clMgM2D) {
  // High-P passivation works only under low-to-moderate chloride; Cl- penetrates phosphate barriers!
  const pFrac = Math.min(1.0, Math.max(0, (phosphorusPct - 0.02) / 0.23));
  const clBreakdown = Math.min(1.0, clMgM2D / 160);
  const passivMult = 1.0 - pFrac * 0.55 * (1 - clBreakdown * 0.85);
  const nModern = 0.62 + 0.22 * Math.min(1.0, clMgM2D / 200);
  const nPillar = 0.34 + 0.38 * clBreakdown;
  const n = nModern * (1 - pFrac) + nPillar * pFrac;
  const r1Eff = r1Um * passivMult;
  return (r1Eff * Math.pow(Math.max(1, years), n)) / 1000.0;
}

export function evaluateEnv(env, params = {}) {
  const p = { ...DEFAULTS, ...params };
  const so2 = params.so2_ug_m3 !== undefined ? params.so2_ug_m3 : (env?.so2_ug_m3 ?? p.so2_ug_m3);
  const cl = params.chloride_mg_m2_d !== undefined ? params.chloride_mg_m2_d : (env?.chloride_mg_m2_d ?? p.chloride_mg_m2_d);
  const rh = params.rh_pct !== undefined ? params.rh_pct : (env?.rh_pct ?? p.rh_pct);
  const T = params.temp_c !== undefined ? params.temp_c : (env?.temp_c ?? p.temp_c);

  const firstYearModernUm = iso9223FirstYearUm(so2, cl, rh, T);
  const category = isoCategory(firstYearModernUm);

  const loss100YrModernMm = depthLossMm(firstYearModernUm, 100, 0.02, cl);
  const loss100YrPillarMm = depthLossMm(firstYearModernUm, 100, p.phosphorus_pct, cl);
  const lossHorizonModernMm = depthLossMm(firstYearModernUm, p.years, 0.02, cl);
  const lossHorizonPillarMm = depthLossMm(firstYearModernUm, p.years, p.phosphorus_pct, cl);

  const pillarRemainingRadiusPct = Math.max(0, ((p.pillar_radius_mm - lossHorizonPillarMm) / p.pillar_radius_mm) * 100);
  const modernRemainingRadiusPct = Math.max(0, ((p.pillar_radius_mm - lossHorizonModernMm) / p.pillar_radius_mm) * 100);

  return {
    id: env?.id ?? 'custom',
    name: env?.name ?? 'Custom',
    so2, cl, rh, T,
    firstYearModernUm,
    isoCategory: category,
    loss100YrModernMm,
    loss100YrPillarMm,
    lossHorizonModernMm,
    lossHorizonPillarMm,
    pillarRemainingRadiusPct,
    modernRemainingRadiusPct,
    protectionRatioX: lossHorizonModernMm / Math.max(0.01, lossHorizonPillarMm),
  };
}
