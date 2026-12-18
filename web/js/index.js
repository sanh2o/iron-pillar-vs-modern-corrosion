import { chrome, loadData, fmt, COL, hBars, defaults, evaluateEnv } from './common.js';
chrome('index');
const data = await loadData();
const rows = data.environments.map((e) => ({ e, r: evaluateEnv(e, {}) }));

hBars(document.getElementById('r1-chart'), rows.map(({ e, r }) => [
  e.name.split('·')[0].trim(), r.firstYearModernUm, r.isoCategory === 'CX' || r.isoCategory === 'C5' ? COL.terra : COL.teal,
  `<b>${e.name}</b> (${r.isoCategory})<br>ISO 9223 1st-year mild steel: ${fmt.n(r.firstYearModernUm, 1)} µm/yr<br>Rain: ${e.rain_mm_yr} mm · Cl⁻: ${e.chloride_mg_m2_d} mg/m²·d`,
]), { W: 540, left: 120, unit: (v) => `${fmt.n(v, 0)} µm/yr` });

hBars(document.getElementById('loss-chart'), rows.map(({ e, r }) => [
  e.name.split('·')[0].trim(), r.loss100YrPillarMm, r.loss100YrPillarMm < 1.0 ? COL.sage : COL.ochre,
  `<b>${e.name}</b><br>100-yr High-P Pillar: ${fmt.n(r.loss100YrPillarMm, 2)} mm vs Mild: ${fmt.n(r.loss100YrModernMm, 2)} mm`,
]), { W: 540, left: 120, unit: (v) => `${fmt.n(v, 2)} mm` });

document.getElementById('env-rows').innerHTML = rows.map(({ e, r }) => `<tr>
  <td><a href="calculator.html?e=${e.id}"><strong>${e.name}</strong></a><div class="small">${e.rain_mm_yr} mm/yr · ${e.rainy_days_yr} wet days</div></td>
  <td><span class="chip ${r.isoCategory === 'CX' || r.isoCategory === 'C5' ? 'bad' : 'good'}">${r.isoCategory}</span></td>
  <td class="n">${fmt.n(r.firstYearModernUm, 1)} µm</td>
  <td class="n">${fmt.n(r.loss100YrPillarMm, 2)} mm</td>
  <td class="n">${fmt.n(r.loss100YrModernMm, 2)} mm</td>
  <td class="n"><strong>${fmt.n(r.lossHorizonPillarMm, 2)} mm</strong></td>
  <td class="n">${fmt.n(r.lossHorizonModernMm, 1)} mm</td>
</tr>`).join('');

document.getElementById('findings').innerHTML = [
  ['1. High phosphorus + dry inland Delhi unlocked passivation', 'At ~0.25% P and just 3 mg/m²·d chloride deposition, misawite and crystalline FePO₄·H₂O drop the corrosion exponent from ~0.62 to ~0.34—leaving <1 mm loss across 1,600 years.'],
  ['2. Move the same pillar to Konark or Mumbai and it fails', 'Salt spray (180–260 mg/m²·d Cl⁻) breaks down the phosphate barrier just like coastal iron beams at the 13th-century Konark Sun Temple, multiplying metal loss by >10×.'],
  ['3. Geography shares half the credit with metallurgy', 'Modern mild steel still corrodes much faster in Delhi than high-P wrought iron, yet neither metallurgy nor climate alone explains the Iron Pillar—both are required simultaneously.'],
].map(([t, b]) => `<div class="card"><h3>${t}</h3><p class="small" style="color:var(--ink2)">${b}</p></div>`).join('');
