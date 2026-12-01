# 90-second demo: from the PM backlog to C-suite portfolio health

A ~98-second, first-person demo recorded from the real app (replay mode, synthetic Keystone Directory tenant). It opens on **Prioritize** (what to build next, and why), walks the rank-#1 theme's CD3 math, and then crossfades to **Executive · Portfolio health** to show the same numbers rolled up for the C-suite.

| Download | What it is |
|---|---|
| [`out/signalcore-90s-voiceover.mp4`](out/signalcore-90s-voiceover.mp4) | Narrated (male voice, first person), no subtitles |
| [`out/signalcore-90s-walkthrough.mp4`](out/signalcore-90s-walkthrough.mp4) | No voiceover; curated subtitles are part of the picture, so nothing else is needed to show them |

Both are 1920×1080, 30 fps, H.264/AAC, from the same recording, so they line up frame for frame.

## Storyboard

| Time | Screen | Highlighted |
|---|---|---|
| 0:00 | Prioritize | SignalCore prototype, synthetic tenant, Prioritize vs Executive tabs |
| 0:14 | Prioritize · KPIs | 19 themes · $874K raw CoD/week · $540K evidence-adjusted · Do now / Validate fast / Blocked |
| 0:27 | Evidence × Cost of Delay | Axes, DO NOW and VALIDATE FAST quadrants |
| 0:36 | TH-14 detail | Evidence 59 × $198K = $117K ÷ 4+4 weeks = CD3 14,591 (#1), Say · Do · Pay |
| 0:55 | Transition | Executive tab, crossfade |
| 0:59 | Portfolio health · KPIs | $46.9M ARR · same $540K · 49% capacity on low-demand modules |
| 1:12 | Lifecycle & PMF matrix | AI Agent Access +19.1% · Patch Management (home of TH-14) mature and slipping |
| 1:24 | Capital allocation · Portfolio PBR | Patch Management underfunded 15.5 pts · grounded claims |

## Files

| File | Purpose |
|---|---|
| `script.json` | Each spoken line paired with its curated subtitle(s); voice and pace |
| `synth.py` | Local Kokoro TTS (open weights, nothing leaves the machine) → per-scene audio + `timing.json` |
| `timing.json` | Scene and line timings; paces the recording and places audio and subtitles |
| `record.js` | Drives the app with Playwright: scripted cursor, labelled spotlight boxes, page crossfade; captures the DevTools screencast |
| `assemble.py` | Builds both MP4s: voiceover cut, and the no-voiceover cut with subtitles rendered in |

## Rebuild

```bash
python3 -m venv ~/tts && ~/tts/bin/pip install kokoro-onnx soundfile
# model files: kokoro-v1.0.onnx and voices-v1.0.bin from the kokoro-onnx GitHub releases (model-files-v1.0)
~/tts/bin/python video/demo90/synth.py kokoro-v1.0.onnx voices-v1.0.bin /tmp/demo90
SIGNALCORE_MODE=replay .venv/bin/uvicorn signalcore.api:app --port 8000 &
node video/demo90/record.js /tmp/demo90
python3 video/demo90/assemble.py /tmp/demo90 /tmp/demo90/audio video/demo90/out
```

Edit a line in `script.json` and rerun all three steps; the recording re-paces itself from the new timings.
