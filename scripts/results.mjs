import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { defaults, evaluateEnv } from '../web/js/model.js';

const root = new URL('..', import.meta.url);
const data = JSON.parse(readFileSync(new URL('web/data/study.json', root)));
const base = defaults();

const rows = data.environments.map((e) => {
  const r = evaluateEnv(e, {});
  return {
    id: e.id,
    name: e.name,
    rain_mm: e.rain_mm_yr,
    iso_cat: r.isoCategory,
    r1_um_yr: r.firstYearModernUm.toFixed(1),
    pillar_100y_mm: r.loss100YrPillarMm.toFixed(2),
    modern_100y_mm: r.loss100YrModernMm.toFixed(2),
    pillar_1600y_mm: r.lossHorizonPillarMm.toFixed(2),
    modern_1600y_mm: r.lossHorizonModernMm.toFixed(2),
  };
});

mkdirSync(new URL('results/', root), { recursive: true });
const keys = Object.keys(rows[0]);
writeFileSync(new URL('results/results.csv', root), [keys.join(','), ...rows.map((r) => keys.map((k) => `"${r[k]}"`).join(','))].join('\n') + '\n');
let md = `# Reference Results — Iron Pillar vs. Modern Corrosion Kinetics\n\n| Environment | IMD Rain | ISO 9223 | r₁ (µm/yr) | High-P 100 yr | Mild 100 yr | High-P 1600 yr | Mild 1600 yr |\n|---|---:|---|---:|---:|---:|---:|---:|\n`;
for (const r of rows) {
  md += `| ${r.name} | ${r.rain_mm} mm | ${r.iso_cat} | ${r.r1_um_yr} | ${r.pillar_100y_mm} mm | ${r.modern_100y_mm} mm | ${r.pillar_1600y_mm} mm | ${r.modern_1600y_mm} mm |\n`;
}
writeFileSync(new URL('results/RESULTS.md', root), md);
console.log(`wrote ${rows.length} rows`);
