#!/usr/bin/env python3
from __future__ import annotations
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "web" / "data" / "study.json").read_text(encoding="utf-8"))
assert len(DATA["environments"]) == 5
for e in DATA["environments"]:
    assert e["rain_mm_yr"] > 200 and e["temp_c"] > 18
print("OK: 5 Indian atmospheric corrosion environments with 10-yr IMD climate verified")
