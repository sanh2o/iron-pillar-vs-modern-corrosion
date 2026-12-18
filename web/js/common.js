import { renderChrome, fmt, COL, svg, text, scale, hBars, clear, hover } from './kit.js';
import { defaults, iso9223FirstYearUm, depthLossMm, evaluateEnv } from './model.js';

export const REPO = 'https://github.com/sanh2o/iron-pillar-vs-modern-corrosion';
export async function loadData() {
  const d = await (await fetch('data/study.json')).json();
  d.byId = Object.fromEntries(d.environments.map((e) => [e.id, e]));
  return d;
}
export function chrome(active) {
  renderChrome({
    brandMain: 'Iron Pillar Corrosion', brandSub: '· ISO 9223 Audit', repo: REPO,
    tabs: [['index', 'index.html', 'Environments'], ['calc', 'calculator.html', 'Calculator'], ['methods', 'methods.html', 'Methods &amp; sources']],
    active,
    footerHtml: `Independent metallurgy audit under <a href="https://sanh2o.github.io/">sanh2o / RetroEngineering</a>. ISO 9223 + IMD 2015–2024 grids. Model in <a href="${REPO}/blob/main/web/js/model.js">model.js</a>.`,
  });
}
export function curveSvg(host, env, params, { W = 540, H = 220 } = {}) {
  const yrs = [1, 25, 100, 250, 500, 800, 1200, 1600];
  const r1 = iso9223FirstYearUm(params.so2_ug_m3, params.chloride_mg_m2_d, params.rh_pct, params.temp_c);
  const ptsM = yrs.map((y) => ({ y, d: depthLossMm(r1, y, 0.02, params.chloride_mg_m2_d) }));
  const ptsP = yrs.map((y) => ({ y, d: depthLossMm(r1, y, params.phosphorus_pct, params.chloride_mg_m2_d) }));
  const L = 52, R = 18, T = 20, B = 30;
  const maxD = Math.min(200, Math.max(5, ...ptsM.map((x) => x.d))) * 1.08;
  const xS = scale(0, 1600, L, W - R), yS = scale(0, maxD, H - B, T);
  const el = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart' });
  svg('polyline', { points: ptsM.map((x) => `${xS(x.y)},${yS(Math.min(maxD, x.d))}`).join(' '), fill: 'none', stroke: COL.terra, 'stroke-width': 2.5 }, el);
  svg('polyline', { points: ptsP.map((x) => `${xS(x.y)},${yS(Math.min(maxD, x.d))}`).join(' '), fill: 'none', stroke: COL.teal, 'stroke-width': 2.5 }, el);
  ptsP.forEach((x, i) => {
    const c = svg('circle', { cx: xS(x.y), cy: yS(Math.min(maxD, x.d)), r: 3.4, fill: COL.teal }, el);
    hover(c, `<b>Year ${x.y}</b><br>High-P iron (${params.phosphorus_pct}% P): ${fmt.n(x.d, 2)} mm<br>Mild steel (0.02% P): ${fmt.n(ptsM[i].d, 2)} mm`);
    if (x.y === 1 || x.y % 400 === 0) text(el, xS(x.y), H - 10, `${x.y}y`, { 'text-anchor': 'middle', class: 'lbl' });
  });
  text(el, L, T, 'Cumulative metal loss mm (Teal=High-P · Terra=Mild steel)', { class: 'lbl' });
  host.appendChild(el);
}
export { fmt, COL, svg, text, scale, hBars, clear, hover, defaults, evaluateEnv };
