#!/usr/bin/env python3
"""Extract real 10-yr (2015-2024) IMD rainfall & temperature for 5 Indian corrosion environments."""
from __future__ import annotations

import json
import os
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
HYDRODATA = Path(os.environ.get("HYDRODATA_DIR", str(Path.home() / "hydrodata")))
IMD_RAIN = HYDRODATA / "raw" / "imd_rain"
IMD_TEMP = HYDRODATA / "raw" / "imd_temp"
OUT = ROOT / "web" / "data" / "study.json"
OUT.parent.mkdir(parents=True, exist_ok=True)

# (id, name, state, lat, lon, cl_mg_m2_d, so2_ug_m3, rh_pct, note)
ENVS = [
    ("delhi_mehrauli", "Delhi · Mehrauli Pillar", "Delhi", 28.52, 77.18, 3, 18, 54,
     "Inland semi-arid climate: low chloride spray lets high-P misawite/phosphate passivation lock in 1,600-year survival."),
    ("mumbai_coast", "Mumbai · Marine Drive", "Maharashtra", 18.94, 72.82, 180, 24, 76,
     "Arabian Sea salt spray + monsoon humidity penetrate phosphate rust barriers aggressively."),
    ("konark_coast", "Konark · Bay of Bengal", "Odisha", 19.89, 86.09, 260, 8, 79,
     "Severe coastal chloride (260 mg/m²·d): explains heavy flaking/corrosion on exposed 13th-century Sun Temple iron beams."),
    ("chennai_marina", "Chennai · Marina Coast", "Tamil Nadu", 13.05, 80.28, 210, 16, 75,
     "Year-round warm coastal humidity and salt aerosols drive rapid ISO C5/CX carbon-steel corrosion."),
    ("jamshedpur_ind", "Jamshedpur · Industrial Belt", "Jharkhand", 22.80, 86.20, 8, 68, 65,
     "Elevated industrial SO₂ (68 µg/m³) raises acid deposition even hundreds of km from the coast."),
]


def nearest_valid_rain(lat: float, lon: float) -> tuple[float, float]:
    i0 = int(round((lat - 6.5) / 0.25))
    j0 = int(round((lon - 66.5) / 0.25))
    sample = np.fromfile(IMD_RAIN / "rain_2024.bin", dtype="<f4").reshape(-1, 129, 135)
    best = (i0, j0)
    best_d = 999
    for di in range(-2, 3):
        for dj in range(-2, 3):
            ii, jj = max(0, min(128, i0 + di)), max(0, min(134, j0 + dj))
            if float(np.mean(sample[:, ii, jj] >= 0)) > 0.9 and (di * di + dj * dj) < best_d:
                best_d = di * di + dj * dj
                best = (ii, jj)
    ii, jj = best
    tot_mm, wet_days = 0.0, 0.0
    for yr in range(2015, 2025):
        arr = np.fromfile(IMD_RAIN / f"rain_{yr}.bin", dtype="<f4").reshape(-1, 129, 135)[:, ii, jj]
        ok = arr >= 0
        tot_mm += float(np.sum(arr[ok]))
        wet_days += float(np.sum(arr[ok] >= 2.5))
    return round(tot_mm / 10.0, 0), round(wet_days / 10.0, 0)


def nearest_valid_temp(lat: float, lon: float) -> float:
    i0 = int(round(lat - 7.5))
    j0 = int(round(lon - 67.5))
    sample = np.fromfile(IMD_TEMP / "tmax_2024.bin", dtype="<f4").reshape(-1, 31, 31)
    best = (i0, j0)
    best_d = 999
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            ii, jj = max(0, min(30, i0 + di)), max(0, min(30, j0 + dj))
            v = sample[:, ii, jj]
            if float(np.mean((v > -20) & (v < 60))) > 0.8 and (di * di + dj * dj) < best_d:
                best_d = di * di + dj * dj
                best = (ii, jj)
    ii, jj = best
    vals = []
    for yr in range(2015, 2025):
        ax = np.fromfile(IMD_TEMP / f"tmax_{yr}.bin", dtype="<f4").reshape(-1, 31, 31)[:, ii, jj]
        an = np.fromfile(IMD_TEMP / f"tmin_{yr}.bin", dtype="<f4").reshape(-1, 31, 31)[:, ii, jj]
        ok = (ax > -20) & (ax < 60) & (an > -20) & (an < 60)
        vals.append(0.5 * (ax[ok] + an[ok]))
    return round(float(np.mean(np.concatenate(vals))), 1)


def main() -> None:
    rows = []
    for eid, name, state, lat, lon, cl, so2, rh, note in ENVS:
        rain_mm, rainy_days = nearest_valid_rain(lat, lon)
        temp_c = nearest_valid_temp(lat, lon)
        rows.append({
            "id": eid,
            "name": name,
            "state": state,
            "rain_mm_yr": rain_mm,
            "rainy_days_yr": rainy_days,
            "temp_c": temp_c,
            "chloride_mg_m2_d": cl,
            "so2_ug_m3": so2,
            "rh_pct": rh,
            "note": note,
        })
        print(f"  {eid}: T={temp_c}C, rain={rain_mm}mm, wet={rainy_days}d")

    payload = {
        "study": "iron-pillar-vs-modern-corrosion",
        "environments": rows,
        "sources": [
            {"label": "ISO 9223:2012 Atmospheric Corrosion Dose-Response", "detail": "Standard carbon-steel first-year rate equation driven by SO₂ (µg/m³), Cl⁻ deposition (mg/m²·d), RH (%), and temperature (°C)."},
            {"label": "IMD 0.25° Rain & 1° Temperature Grids (2015–2024)", "detail": "Ten-year annual rainfall, rainy days (≥2.5 mm), and annual mean temperature for Delhi, Mumbai, Konark, Chennai, and Jamshedpur."},
            {"label": "IIT Kanpur (Balasubramaniam) Iron Pillar Metallurgy", "detail": "High-phosphorus (~0.25% P) forge-welded wrought iron crystalline FePO₄·H₂O / δ-FeOOH misawite passive layer kinetics vs. mild steel (0.02% P)."},
        ],
    }
    OUT.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"wrote {len(rows)} environments to {OUT}")


if __name__ == "__main__":
    main()
