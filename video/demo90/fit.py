"""Fit a narration into a target length without cutting script: trim the silence the TTS leaves around each line,
then apply a gentle pitch-preserving tempo change if it is still too long.

    python3 fit.py <audio dir> <timing.json> <target seconds>

Rewrites the scene WAVs in <audio dir> and the timing file in place (same format as synth.py).
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

LEAD, GAP, TAIL = 0.25, 0.30, 0.40
MAX_TEMPO = 1.10


def ff(src, dst, af):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-af", af, str(dst)], check=True)


def main(adir, timing_path, target):
    adir, timing_path, target = Path(adir), Path(timing_path), float(target)
    timing = json.loads(timing_path.read_text())
    tmp = Path(tempfile.mkdtemp())
    trim = ("silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.05,areverse,"
            "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.08,areverse")
    clips = {}
    for sc in timing:
        audio, sr = sf.read(adir / f"{sc['id']}.wav", dtype="float32")
        for i, ln in enumerate(sc["lines"]):
            p = tmp / f"{sc['id']}_{i}.wav"
            sf.write(p, audio[int(ln["start"] * sr):int(ln["end"] * sr)], sr)
            q = tmp / f"{sc['id']}_{i}_t.wav"
            ff(p, q, trim)
            clips[(sc["id"], i)] = q
    speech = sum(sf.info(q).duration for q in clips.values())
    pauses = sum(LEAD + TAIL + GAP * (len(sc["lines"]) - 1) for sc in timing)
    tempo = min(MAX_TEMPO, max(1.0, speech / max(1.0, target - pauses)))
    print(f"speech {speech:.1f}s + pauses {pauses:.1f}s; tempo x{tempo:.3f}")
    total = 0.0
    for sc in timing:
        parts, t, sr = [], LEAD, 24000
        for i, ln in enumerate(sc["lines"]):
            q = clips[(sc["id"], i)]
            if tempo > 1.0:
                r = tmp / f"{sc['id']}_{i}_r.wav"; ff(q, r, f"atempo={tempo:.4f}"); q = r
            w, sr = sf.read(q, dtype="float32")
            d = len(w) / sr
            ln["start"], ln["end"] = round(t, 3), round(t + d, 3)
            parts.append(w)
            t += d + (GAP if i < len(sc["lines"]) - 1 else TAIL)
        sil = lambda s: np.zeros(int(s * sr), dtype=np.float32)
        out = [sil(LEAD)]
        for i, w in enumerate(parts):
            out += [w, sil(GAP if i < len(parts) - 1 else TAIL)]
        sf.write(adir / f"{sc['id']}.wav", np.concatenate(out), sr)
        sc["dur"] = round(t, 3); total += t
        print(f"{sc['id']:10s} {t:6.2f}s")
    timing_path.write_text(json.dumps(timing, indent=1, ensure_ascii=False))
    print(f"total {total:.1f}s")


if __name__ == "__main__":
    main(*sys.argv[1:4])
