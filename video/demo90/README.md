# 90-second demo: from the PM backlog to C-suite portfolio health

A ~98-second, first-person demo recorded from the real app (replay mode, synthetic Keystone Directory tenant). It opens on **Prioritize** (what to build next, and why), walks the rank-#1 theme's CD3 math, and then crossfades to **Executive · Portfolio health** to show the same numbers rolled up for the C-suite.

| Download | What it is |
|---|---|
| [`out/signalcore-90s-voiceover.mp4`](out/signalcore-90s-voiceover.mp4) | Narrated (male voice, first person), no subtitles |
| [`out/signalcore-90s-walkthrough.mp4`](out/signalcore-90s-walkthrough.mp4) | No voiceover; curated subtitles are part of the picture, so nothing else is needed to show them |
| [`out/signalcore-90s-myvoice.mp4`](out/signalcore-90s-myvoice.mp4) | Narrated in the presenter's own cloned voice (local Chatterbox, from a 40-second sample), no subtitles |
| [`out/signalcore-90s-myvoice-walkthrough.mp4`](out/signalcore-90s-myvoice-walkthrough.mp4) | The same recording, paced to the cloned voice, with no voiceover and subtitles in the picture |

All four are 1920×1080, 30 fps, H.264/AAC. Each pair comes from one recording, so its two cuts line up frame for frame. The cloned-voice audio carries Chatterbox's inaudible watermark marking it as AI-generated.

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
| `clone_synth.py` | Same script in a cloned voice (Chatterbox, open weights, local) from a 30–60 s reference recording |
| `fit.py` | Trims TTS silences and applies a gentle tempo change (≤10%) to fit a target length |
| `timing-myvoice.json` | Timings for the cloned-voice cut |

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

### Cloned-voice cut

```bash
python3 -m venv ~/clone && ~/clone/bin/pip install chatterbox-tts "setuptools<81"   # weights download from Hugging Face
~/clone/bin/python video/demo90/clone_synth.py my-voice.m4a /tmp/mv /tmp/mv/timing.json
~/clone/bin/python video/demo90/fit.py /tmp/mv/audio /tmp/mv/timing.json 96
DEMO_TIMING=/tmp/mv/timing.json node video/demo90/record.js /tmp/mv
DEMO_TIMING=/tmp/mv/timing.json DEMO_VO_NAME=signalcore-90s-myvoice.mp4 DEMO_WT_NAME=signalcore-90s-myvoice-walkthrough.mp4 \
  python3 video/demo90/assemble.py /tmp/mv /tmp/mv/audio video/demo90/out
```

The reference recording itself is not kept in the repo. Only clone a voice with its owner's consent.
