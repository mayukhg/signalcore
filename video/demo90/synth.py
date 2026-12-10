"""Synthesise the 90-second demo voiceover with local Kokoro TTS (open weights, nothing leaves the machine).

    python synth.py <kokoro-v1.0.onnx> <voices-v1.0.bin> <outdir>

Writes <outdir>/audio/<scene>.wav and video/demo90/timing.json: each scene's duration and each line's
start/end inside its scene. DEMO_SCRIPT and DEMO_TIMING override the script and timing paths. record.js paces scenes from timing.json; assemble.py places audio and subtitles from it.
"""
import json
import os
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = Path(__file__).resolve().parent
LEAD, GAP, TAIL = 0.25, 0.30, 0.40   # seconds of silence: before the first line, between lines, after the last


def main(model, voices, out):
    script = json.loads(Path(os.environ.get("DEMO_SCRIPT", HERE / "script.json")).read_text())
    k = Kokoro(model, voices)
    adir = Path(out) / "audio"
    adir.mkdir(parents=True, exist_ok=True)
    timing = []
    for sc in script["scenes"]:
        parts, lines, t, sr = [], [], LEAD, 24000
        for i, ln in enumerate(sc["lines"]):
            samples, sr = k.create(ln["say"], voice=script["voice"], speed=script["speed"], lang="en-us")
            d = len(samples) / sr
            lines.append({"start": round(t, 3), "end": round(t + d, 3), "sub": ln["sub"]})
            parts.append(samples)
            t += d + (GAP if i < len(sc["lines"]) - 1 else TAIL)
        sil = lambda s: np.zeros(int(s * sr), dtype=np.float32)
        audio = [sil(LEAD)]
        for i, p in enumerate(parts):
            audio += [p, sil(GAP if i < len(parts) - 1 else TAIL)]
        sf.write(adir / f"{sc['id']}.wav", np.concatenate(audio), sr)
        timing.append({"id": sc["id"], "dur": round(t, 3), "lines": lines})
        print(f"{sc['id']:10s} {t:6.2f}s")
    Path(os.environ.get("DEMO_TIMING", HERE / "timing.json")).write_text(json.dumps(timing, indent=1, ensure_ascii=False))
    print(f"total {sum(s['dur'] for s in timing):.1f}s")


if __name__ == "__main__":
    main(*sys.argv[1:4])
