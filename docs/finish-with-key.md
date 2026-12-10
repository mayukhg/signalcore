# Finish with a key: the neutral profile and the 25% Pay weighting

Two changes are built but switched off, because they change text the AI models see, and the recorded replay run (`fixtures/llm_cache.jsonl`) only covers the prompts it has already seen:

| Switch | Off (today) | On |
|---|---|---|
| `SIGNALCORE_TENANT` | `keystone`: Keystone Directory, identity/device module names | `sample`: "Sample IT SaaS portfolio", generic module names |
| `SIGNALCORE_SILENT_WEIGHT` | `1.0`: accounts whose usage is falling but who never complained count in full in Pay and Cost of Delay | `0.25`: they count at a quarter in both |

Turning them on needs one live run with an Anthropic API key. It costs a few dollars and takes about 15 minutes.

## 1. Give a session the key

1. In the Claude Code app, open the cloud environment menu in the session's title bar, choose **Edit**, and add an environment variable `ANTHROPIC_API_KEY` with your key. Anyone who uses this environment, and commands run in its sessions, can read it.
2. Start a **new** session on branch `claude/determined-cerf-116zwh` (a running session doesn't pick up new variables).
3. Ask it: "Follow docs/finish-with-key.md."

## 2. What that session runs

```bash
make setup
export SIGNALCORE_TENANT=sample SIGNALCORE_SILENT_WEIGHT=0.25

# 1) fresh tenant with the neutral names, then a live run that records every model call
rm -f data/signalcore.db && .venv/bin/python -m signalcore.data.generate
mv fixtures/llm_cache.jsonl fixtures/llm_cache.keystone.jsonl          # keep the old recording
SIGNALCORE_MODE=live .venv/bin/python -m signalcore.pipeline.graph     # writes fixtures/llm_cache.jsonl

# 2) record the four suggested Ask answers (they replay offline in demos)
#    start the app live and click each suggested question once, or call POST /api/ask for each

# 3) make the new settings the defaults
#    signalcore/data/tenant.py:   NAME = os.environ.get("SIGNALCORE_TENANT", "sample")
#    signalcore/pipeline/score.py: SILENT_WEIGHT = float(os.environ.get("SIGNALCORE_SILENT_WEIGHT", "0.25"))

# 4) check
make test
grep -ci keystone fixtures/llm_cache.jsonl      # expect 0
SIGNALCORE_MODE=replay .venv/bin/python -m signalcore.pipeline.graph   # must replay with no misses
```

Check the result in the app before rebuilding anything:

- The ranking should match the "Rank, quiet at 25%" column the app already shows: TH-04 (Workday sync) #1, TH-02 #2, TH-14 (patch policies) about #4 at roughly $56K/week. The skeptic now sees the discounted numbers, so its penalty on TH-14 may change; that's expected and is the point of re-running it.
- The banner should read "Demo tenant · Sample IT SaaS portfolio · all data is made up".
- Module names should be generic (for example "Software Updates" instead of "Patch Management").

The case and videos already tell the story at 25% ("the skeptic caught its own #1 pick"). After the re-record, "as scored" and the 25% view become the same ranking, so update the case's first table (rank as scored) and the videos' first beat to the new figures.

## 3. Rebuild what people see

```bash
make deck && make standalone

# videos (voice model files: kokoro-v1.0.onnx and voices-v1.0.bin from the kokoro-onnx GitHub releases, model-files-v1.0)
SIGNALCORE_MODE=replay .venv/bin/uvicorn signalcore.api:app --port 8000 &
for c in 90 120; do
  DEMO_SCRIPT=video/story/script-$c.json DEMO_TIMING=video/story/timing-$c.json \
    ~/tts/bin/python video/demo90/synth.py kokoro-v1.0.onnx voices-v1.0.bin /tmp/story$c
  ~/tts/bin/python video/story/pace.py video/story/timing-$c.json /tmp/story$c/audio
  DEMO_CUT=$c node video/story/record.js /tmp/story$c
  DEMO_TIMING=video/story/timing-$c.json DEMO_VO_NAME=signalcore-story-${c}s-voiceover.mp4 \
    DEMO_WT_NAME=signalcore-story-${c}s-walkthrough.mp4 \
    python3 video/demo90/assemble.py /tmp/story$c /tmp/story$c/audio video/story/out
done
```

The narration says "a fictional IT SaaS company" and names no modules, so the scripts don't change. Check the spotlight labels in `video/story/record.js`, which quote on-screen figures (evidence 59, × 0.75), and update them if the re-run moved those numbers. Also update the figures in `docs/case-study.md`.
