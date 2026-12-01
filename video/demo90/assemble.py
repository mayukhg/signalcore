"""Assemble both cuts of the 90-second demo from one recording.

    python3 video/demo90/assemble.py <recording dir> <audio dir> <out dir>

Writes to <out dir>:
  signalcore-90s-voiceover.mp4      narrated, no subtitles
  signalcore-90s-walkthrough.mp4    no voiceover; curated subtitles rendered into the picture (no sidecar file needed)
"""
import json
import os
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
FADE_IN, FADE_OUT = 0.6, 1.2
MIN_CUE = 1.6          # seconds a subtitle stays up, at least
CPS = 17.0             # reading speed used to share a line's time between its subtitle cues


def ts_ass(t):
    cs = int(round(t * 100)); h, cs = divmod(cs, 360000); m, cs = divmod(cs, 6000); s, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def cues(timing, marks, t0, total):
    """Subtitle cues on the video's clock: each scene's lines offset by when that scene actually started."""
    start_of = {m["id"]: m["t"] - t0 for m in marks}
    out = []
    for sc in timing:
        base = start_of[sc["id"]]
        for ln in sc["lines"]:
            a, b = base + ln["start"], base + ln["end"]
            weights = [max(len(s), 12) / CPS for s in ln["sub"]]
            k = (b - a) / sum(weights)
            for s, w in zip(ln["sub"], weights):
                out.append([a, a + w * k, s]); a += w * k
    # each cue stays up until the next one starts (no flicker in pauses); the last one holds until the fade-out
    for i, c in enumerate(out[:-1]):
        c[1] = out[i + 1][0] - 0.08
    out[-1][1] = max(out[-1][1] + MIN_CUE, total - FADE_OUT)
    return out


def main(rec, audio, outdir):
    rec, audio, outdir = Path(rec), Path(audio), Path(outdir)
    outdir.mkdir(parents=True, exist_ok=True)
    tl = json.loads((rec / "timeline.json").read_text())
    timing = json.loads(Path(os.environ.get("DEMO_TIMING", HERE / "timing.json")).read_text())
    frames, marks = tl["frames"], tl["marks"]
    t0, end = frames[0]["t"], marks[-1]["t"]
    total = end - t0

    lines = []
    for i, f in enumerate(frames):
        nxt = frames[i + 1]["t"] if i + 1 < len(frames) else end
        lines += [f"file '{(rec / 'frames' / f['file']).as_posix()}'", f"duration {max(0.001, nxt - f['t']):.4f}"]
    lines.append(f"file '{(rec / 'frames' / frames[-1]['file']).as_posix()}'")
    (rec / "frames.txt").write_text("\n".join(lines) + "\n")

    # subtitles, rendered into the no-voiceover cut
    cs = cues(timing, marks, t0, total)
    ass = rec / "subs.ass"
    ass.write_text(f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Inter,46,&H00FFFFFF,&H00FFFFFF,&H26120D0A,&H00000000,1,0,0,0,100,100,0,0,3,16,0,2,160,160,58,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "".join(f"Dialogue: 0,{ts_ass(a)},{ts_ass(b)},Sub,,0,0,0,,{{\\fad(140,140)}}{s}\n" for a, b, s in cs), encoding="utf-8")

    base_vf = (f"scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x0A0D12,fps=30,"
               f"fade=t=in:st=0:d={FADE_IN},fade=t=out:st={total - FADE_OUT:.3f}:d={FADE_OUT}")
    venc = ["-c:v", "libx264", "-preset", "slow", "-crf", "19", "-tune", "stillimage", "-pix_fmt", "yuv420p"]
    aenc = ["-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", "-t", f"{total:.3f}"]
    vin = ["-f", "concat", "-safe", "0", "-i", str(rec / "frames.txt")]

    # 1) voiceover cut
    scenes = [m for m in marks if (audio / f"{m['id']}.wav").exists()]
    inputs, filt = [], []
    for k, m in enumerate(scenes):
        inputs += ["-i", str(audio / f"{m['id']}.wav")]
        d = max(0, int((m["t"] - t0) * 1000))
        filt.append(f"[{k + 1}:a]adelay={d}|{d}[a{k}]")
    mix = "".join(f"[a{k}]" for k in range(len(scenes)))
    filt.append(f"{mix}amix=inputs={len(scenes)}:normalize=0,apad,atrim=0:{total:.3f},loudnorm=I=-16:TP=-1.5:LRA=11,"
                f"afade=t=out:st={total - FADE_OUT:.3f}:d={FADE_OUT}[aout]")
    filt.append(f"[0:v]{base_vf}[vout]")
    vo = outdir / os.environ.get("DEMO_VO_NAME", "signalcore-90s-voiceover.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *vin, *inputs, "-filter_complex", ";".join(filt),
                    "-map", "[vout]", "-map", "[aout]", *venc, *aenc, str(vo)], check=True)

    # 2) no-voiceover cut with burned-in subtitles
    wt = outdir / os.environ.get("DEMO_WT_NAME", "signalcore-90s-walkthrough.mp4")
    assp = str(ass).replace("\\", "/").replace(":", "\\:")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *vin, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
                    "-filter_complex", f"[0:v]{base_vf},subtitles='{assp}'[vout]",
                    "-map", "[vout]", "-map", "1:a", *venc, *aenc, str(wt)], check=True)

    for p in (vo, wt):
        print(f"wrote {p} ({p.stat().st_size / 1e6:.1f} MB)")
    print(f"length {total:.1f}s, {len(frames)} frames, {len(cs)} subtitle cues")


if __name__ == "__main__":
    main(*sys.argv[1:4])
