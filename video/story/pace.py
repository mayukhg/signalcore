"""Give each scene room to breathe: add silence before and after its narration so the screen can be read.

    python pace.py <timing.json> <audio dir>

HOLD[scene] seconds are added: 40% before the first line, 60% after the last. Rewrites the scene WAVs and the
timing file in place, so record.js and assemble.py pick the new pacing up unchanged.
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

HOLD = {"setup": 2.5, "top": 3.5, "skeptic": 5.0, "rows": 6.0, "drop": 4.0, "decision": 5.0, "unblock": 7.0, "close": 3.0}


def main(timing_path, audio):
    timing = json.loads(Path(timing_path).read_text())
    for sc in timing:
        h = HOLD.get(sc["id"], 0)
        pre, post = round(h * .4, 3), round(h * .6, 3)
        wav = Path(audio) / f"{sc['id']}.wav"
        x, sr = sf.read(wav, dtype="float32")
        sf.write(wav, np.concatenate([np.zeros(int(pre * sr), np.float32), x, np.zeros(int(post * sr), np.float32)]), sr)
        for ln in sc["lines"]:
            ln["start"] = round(ln["start"] + pre, 3); ln["end"] = round(ln["end"] + pre, 3)
        sc["dur"] = round(sc["dur"] + h, 3)
        print(f"{sc['id']:10s} {sc['dur']:6.2f}s")
    Path(timing_path).write_text(json.dumps(timing, indent=1, ensure_ascii=False))
    print(f"total {sum(s['dur'] for s in timing):.1f}s")


if __name__ == "__main__":
    main(*sys.argv[1:3])
