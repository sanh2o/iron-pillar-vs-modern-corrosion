import { chrome, loadData, fmt, COL, clear, hBars, curveSvg, defaults, evaluateEnv } from './common.js';
import { PARAMS } from './model.js';
chrome('calc');
const data = await loadData();
const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const state = { eId: data.byId[q.get('e')] ? q.get('e') : 'delhi_mehrauli', p: defaults() };
function loadEnv(id) {
  const e = data.byId[id];
  state.p.so2_ug_m3 = e.so2_ug_m3;
  state.p.chloride_mg_m2_d = e.chloride_mg_m2_d;
  state.p.rh_pct = e.rh_pct;
  state.p.temp_c = e.temp_c;
}
loadEnv(state.eId);

$('env').innerHTML = data.environments.map((x) => `<option value="${x.id}">${x.name}</option>`).join('');
const host = $('params');
for (const [k, [, lo, hi, step, unit, label, kind, note]] of Object.entries(PARAMS)) {
  const d = document.createElement('div'); d.className = 'ctl';
  d.innerHTML = `<label for="p-${k}">${label} <span class="v" id="pv-${k}"></span></label><input type="range" id="p-${k}" min="${lo}" max="${hi}" step="${step}"><div class="src"><span class="kind ${kind}">${kind}</span> ${note}</div>`;
  host.appendChild(d);
  $('p-' + k).oninput = () => { state.p[k] = +$('p-' + k).value; render(); };
}
$('env').onchange = () => { state.eId = $('env').value; loadEnv(state.eId); render(); };
$('reset').onclick = () => { state.p = defaults(); loadEnv(state.eId); render(); };

function render() {
  $('env').value = state.eId;
  for (const [k, [, , , , unit]] of Object.entries(PARAMS)) {
    $('p-' + k).value = state.p[k];
    $('pv-' + k).textContent = `${fmt.n(state.p[k], state.p[k] % 1 ? 2 : 0)} ${unit}`;
  }
  history.replaceState(null, '', `?e=${state.eId}&p=${state.p.phosphorus_pct}&y=${state.p.years}`);

  const env = data.byId[state.eId], r = evaluateEnv(env, state.p);
  $('title').textContent = env.name;
  $('lede').textContent = env.note;
  const kpis = [
    [`${fmt.n(r.lossHorizonPillarMm, 2)} mm`, `high-P loss (${state.p.years} yr)`, r.lossHorizonPillarMm < 2 ? 'good' : 'bad'],
    [`${fmt.n(r.lossHorizonModernMm, 1)} mm`, `mild steel loss (${state.p.years} yr)`, ''],
    [`${r.isoCategory}`, `ISO 9223 class (${fmt.n(r.firstYearModernUm, 1)} µm/yr)`, r.isoCategory === 'CX' || r.isoCategory === 'C5' ? 'bad' : 'good'],
    [`${fmt.n(r.pillarRemainingRadiusPct, 1)}%`, 'remaining 208 mm pillar radius', ''],
    [`${fmt.n(r.protectionRatioX, 1)}×`, 'high-P longevity advantage', ''],
    [`${env.rain_mm_yr} mm/yr`, `${env.rainy_days_yr} wet days (IMD 10-yr)`, ''],
  ];
  $('kpis').innerHTML = kpis.map(([b, s, c]) => `<div class="kpi ${c}"><b>${b}</b><span>${s}</span></div>`).join('');

  curveSvg(clear($('curve-svg')), env, state.p);
  hBars(clear($('comp-chart')), [
    ['High-P Pillar (100 yr)', r.loss100YrPillarMm, COL.teal, `${state.p.phosphorus_pct}% P passivation`],
    ['Mild Steel (100 yr)', r.loss100YrModernMm, COL.ochre, 'Modern 0.02% P structural steel'],
    [`High-P (${state.p.years} yr)`, r.lossHorizonPillarMm, COL.sage, 'Cumulative depth loss'],
    [`Mild (${state.p.years} yr)`, r.lossHorizonModernMm, COL.terra, 'Cumulative depth loss'],
  ], { W: 540, left: 165, unit: (v) => `${fmt.n(v, 2)} mm` });
}
render();
