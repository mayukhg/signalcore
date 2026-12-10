# One-story demo: top theme → what the skeptic caught → the decision

Recorded from the real app (replay mode, demo tenant with made-up data), in two lengths from one recorder. Two screens only: Prioritize and the theme detail.

| Time (90 s cut) | Beat | On screen |
|---|---|---|
| 0:00 | Setup | Demo-tenant banner; "ranks what to build next from what customers say, do and pay" |
| 0:16 | 1 · The top theme | #1 row, TH-14 patch policies; Say and Do pillars |
| 0:31 | 2 · What the skeptic caught | $9M "influenced" on the Pay card → accounts actually complaining hold $0.7M → skeptic cut confidence |
| 0:51 | 3 · The decision | Still #1 because it ships in 8 weeks; the bigger theme (TH-02) is 10 + 13 blocked weeks; fix patching now |
| 1:07 | Close | Every number traces back to a source row |

The 2-minute cut adds the skeptic's questions and cited rows, and TH-02's "Why not higher?", "If unblocked → #1" and dependency path (fund the policy engine next).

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
