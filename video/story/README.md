# One-story demo: the skeptic catches its own #1 pick

Recorded from the real app (replay mode, demo tenant with made-up data), in two lengths from one recorder. Two screens only: Prioritize and the theme detail.

| Beat | On screen |
|---|---|
| Setup | Demo-tenant banner; "ranks what to build next from what customers say, do and pay" |
| 1 · The top theme, as scored | #1 row, TH-14 patch policies; Say and Do pillars |
| 2 · What the skeptic caught | $9M "influenced" on the Pay card → skeptic → accounts actually complaining hold $0.7M, the rest never raised it |
| 3 · It drops | "As scored #1" vs "Quiet decliners at 25%: #4"; the 25% rank column |
| 4 · The decision on this data | Workday sync (TH-04): strong evidence, 5 weeks, nothing blocking; check the quiet accounts before patching |
| Close | Every number traces back to a source row |

The 2-minute cut adds the skeptic's questions and cited rows, and TH-02's "If unblocked → #1" and dependency path (fund the policy engine next).

| File | Purpose |
|---|---|
| `script-90.json`, `script-120.json` | Spoken lines and their subtitles |
| `timing-90.json`, `timing-120.json` | Written by `synth.py` + `pace.py`; pace the recording and place audio and subtitles |
| `pace.py` | Adds a pause around each scene's narration so the screen can be read |
| `record.js` | Drives the app (`DEMO_CUT=90` or `120`), reusing the cursor and spotlight overlay from `video/demo90/record.js` |
| `out/` | `signalcore-story-{90,120}s-voiceover.mp4` (generic local TTS voice) and `-walkthrough.mp4` (no voice, subtitles in the picture) |

Rebuild (Kokoro model files from the kokoro-onnx GitHub releases, model-files-v1.0):

```bash
SIGNALCORE_MODE=replay .venv/bin/uvicorn signalcore.api:app --port 8000 &
for c in 90 120; do
  DEMO_SCRIPT=video/story/script-$c.json DEMO_TIMING=video/story/timing-$c.json \
    ~/tts/bin/python video/demo90/synth.py kokoro-v1.0.onnx voices-v1.0.bin /tmp/story$c
  ~/tts/bin/python video/story/pace.py video/story/timing-$c.json /tmp/story$c/audio
  DEMO_CUT=$c node video/story/record.js /tmp/story$c
  DEMO_TIMING=video/story/timing-$c.json DEMO_VO_NAME=signalcore-story-${c}s-voiceover.mp4 \
    DEMO_WT_NAME=signalcore-story-${c}s-walkthrough.mp4 python3 video/demo90/assemble.py /tmp/story$c /tmp/story$c/audio video/story/out
done
```

The voice is a generic open-weights TTS voice (Kokoro `am_michael`), not the presenter's.
