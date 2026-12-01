"""Voiceover in a cloned voice: the same script, spoken by Chatterbox (open weights, MIT, runs locally)
conditioned on a 30-60 second reference recording of the narrator's own voice.

    python clone_synth.py <reference.wav|m4a|mp3> <outdir> [timing-out.json]

Writes <outdir>/audio/<scene>.wav and a timing file in the same format as synth.py
(default video/demo90/timing-myvoice.json). Point record.js and assemble.py at it with DEMO_TIMING=<path>.
Only use a reference recording of your own voice, or one you have the speaker's permission to clone.
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from chatterbox.tts import ChatterboxTTS

HERE = Path(__file__).resolve().parent
LEAD, GAP, TAIL = 0.25, 0.30, 0.40
EXAGGERATION, CFG = 0.45, 0.5      # calm, presenter-style delivery


def to_wav(src, dst):
    """Any input format -> 24 kHz mono WAV, trimmed of leading/trailing silence and loudness-normalised."""
    af = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.2,areverse,"
          "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.2,areverse,"
          "highpass=f=70,afftdn=nf=-25,loudnorm=I=-18:TP=-2")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-af", af, "-ac", "1", "-ar", "24000", str(dst)], check=True)


def main(ref, out, timing_out=None):
    timing_out = Path(timing_out) if timing_out else HERE / "timing-myvoice.json"
    script = json.loads((HERE / "script.json").read_text())
    torch.manual_seed(7)
    tmp = Path(tempfile.mkdtemp()) / "ref.wav"
    to_wav(ref, tmp)
    print(f"reference: {sf.info(tmp).duration:.1f}s after trimming")
    m = ChatterboxTTS.from_pretrained(device="cuda" if torch.cuda.is_available() else "cpu")
    m.prepare_conditionals(str(tmp), exaggeration=EXAGGERATION)
    adir = Path(out) / "audio"
    adir.mkdir(parents=True, exist_ok=True)
    timing, sr = [], m.sr
    for sc in script["scenes"]:
        parts, lines, t = [], [], LEAD
        for i, ln in enumerate(sc["lines"]):
            w = m.generate(ln["say"], exaggeration=EXAGGERATION, cfg_weight=CFG).squeeze(0).cpu().numpy().astype(np.float32)
            d = len(w) / sr
            lines.append({"start": round(t, 3), "end": round(t + d, 3), "sub": ln["sub"]})
            parts.append(w)
            t += d + (GAP if i < len(sc["lines"]) - 1 else TAIL)
        sil = lambda s: np.zeros(int(s * sr), dtype=np.float32)
        audio = [sil(LEAD)]
        for i, p in enumerate(parts):
            audio += [p, sil(GAP if i < len(parts) - 1 else TAIL)]
        sf.write(adir / f"{sc['id']}.wav", np.concatenate(audio), sr)
        timing.append({"id": sc["id"], "dur": round(t, 3), "lines": lines})
        print(f"{sc['id']:10s} {t:6.2f}s", flush=True)
    timing_out.write_text(json.dumps(timing, indent=1, ensure_ascii=False))
    print(f"total {sum(s['dur'] for s in timing):.1f}s -> {timing_out}")


if __name__ == "__main__":
    main(*sys.argv[1:4])
