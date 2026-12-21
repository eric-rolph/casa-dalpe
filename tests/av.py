"""Temporary capture helper for journey.py. Call stop before each reload."""
import base64
import os
import subprocess
import tempfile
from pathlib import Path


_FPS = 25
_active = {}

# Mirror the game's master connection. Use the same epoch as CDP frame metadata.
# Serialize FileReader jobs so Opus packets stay in MediaRecorder order.
_INSTALL = """() => {
  const orig = AudioNode.prototype.connect;
  const qa = window.__journeyAV = {orig, pending: Promise.resolve()};
  AudioNode.prototype.connect = function(...args) {
    const result = orig.apply(this, args);
    if (args[0] === this.context.destination && !qa.rec) {
      qa.tap = this.context.createMediaStreamDestination();
      qa.master = this;
      orig.call(this, qa.tap);
      const r = qa.rec = new MediaRecorder(qa.tap.stream,
        {mimeType:'audio/webm;codecs=opus', audioBitsPerSecond:128000});
      r.ondataavailable = e => {
        if (!e.data.size) return;
        qa.pending = qa.pending.then(() => new Promise((resolve,reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(reader.error);
          reader.onload = () => {
            window.__journeyOpus(reader.result.split(',')[1]);
            resolve();
          };
          reader.readAsDataURL(e.data);
        }));
      };
      qa.t0 = (performance.timeOrigin + performance.now()) / 1000;
      r.start(500);
    }
    return result;
  };
}"""

_FINISH = """async () => {
  const qa = window.__journeyAV;
  AudioNode.prototype.connect = qa.orig;
  delete window.__journeyAV;
  if (!qa.rec) throw Error('No audio master was connected after av.start');
  const end = (performance.timeOrigin + performance.now()) / 1000;
  await new Promise((resolve,reject) => {
    qa.rec.onstop = resolve;
    qa.rec.onerror = e => reject(e.error);
    qa.rec.stop();
  });
  await qa.pending;
  qa.master.disconnect(qa.tap);
  qa.tap.stream.getTracks().forEach(t => t.stop());
  return [qa.t0, end];
}"""


def start(a):
    """Start after app.ready, before clicking #walk. Replaces the old au()."""
    if a in _active:
        raise RuntimeError("A recording is already active for this page")
    tmp = tempfile.TemporaryDirectory(prefix="capture-", dir=Path(__file__).parent)
    folder = Path(tmp.name)
    cdp = a.context.new_cdp_session(a)
    wav = folder / "sound.webm"
    timeline = (folder / "frames.ffconcat").open("w", encoding="ascii")
    timeline.write("ffconcat version 1.0\n")
    state = {"first": None, "tick": -1, "frames": 0}

    def packet(event):
        if event["name"] == "__journeyOpus":
            with wav.open("ab") as stream:
                stream.write(base64.b64decode(event["payload"]))

    def frame(event):
        if state.get("stopping"):
            return
        try:
            ts = event["metadata"]["timestamp"]
            if state["first"] is None:
                state["first"] = ts
            tick = round((ts - state["first"]) * _FPS)
            if tick <= state["tick"]:
                return
            # Keep one JPEG per output slot. Static gaps hold the previous image.
            filename = f"f{tick:08d}.jpg"
            (folder / filename).write_bytes(base64.b64decode(event["data"]))
            if state["tick"] >= 0:
                timeline.write(f"duration {(tick - state['tick']) / _FPS:.6f}\n")
            timeline.write(f"file '{filename}'\n")
            state["tick"] = tick
            state["frames"] += 1
        finally:
            if not state.get("stopping"):
                cdp.send("Page.screencastFrameAck", {"sessionId": event["sessionId"]})

    try:
        cdp.on("Runtime.bindingCalled", packet)
        cdp.send("Runtime.enable")
        cdp.send("Runtime.addBinding", {"name": "__journeyOpus"})
        cdp.on("Page.screencastFrame", frame)
        cdp.send("Page.startScreencast", dict(format="jpeg", quality=83,
                 maxWidth=1280, maxHeight=720, everyNthFrame=2))
        a.evaluate(_INSTALL)
        _active[a] = (tmp, cdp, timeline, state)
    except Exception:
        cdp.detach()
        timeline.close()
        tmp.cleanup()
        raise


def stop(a, path):
    """Finish before reload. Emit both path and a sibling <stem>-audio.webm."""
    tmp, cdp, timeline, state = _active.pop(a)
    path = Path(path).resolve()
    path.parent.mkdir(parents=True, exist_ok=True)
    with tmp as directory:
        folder = Path(directory)
        try:
            t0, end = a.evaluate(_FINISH)
            state["stopping"] = True
            cdp.send("Page.stopScreencast")
            # Finish any pending acknowledgement before detaching the session.
            cdp.send("Runtime.evaluate", {"expression": "void 0"})
        finally:
            cdp.detach()
            timeline.close()
        sound = folder / "sound.webm"
        if not sound.is_file() or not sound.stat().st_size:
            raise RuntimeError("MediaRecorder emitted no audio")
        audio = path.with_name(path.stem + "-audio.webm")
        os.replace(sound, audio)
        if state["frames"] < 2:
            raise RuntimeError("CDP did not deliver enough viewport frames")
        offset = t0 - state["first"]
        length = end - state["first"]
        if length <= 0 or abs(offset) > 30:
            raise RuntimeError(f"Unexpected capture clock offset {offset:.3f}s")
        print(f"AV {path.name}: {state['frames']} frames, {length:.2f}s, "
              f"audio starts {offset:+.3f}s", flush=True)
        # The concat demuxer reads JPEGs at 25 Hz. Fill sparse slots or static
        # tails with the last frame, preserving each compositor timestamp.
        # Optional local acceleration for simultaneous camera recordings.
        codec = (["-c:v", "av1_nvenc", "-preset", "p3", "-cq", "21", "-b:v", "0"]
                 if os.environ.get("ALPE_NVENC") == "1" else
                 ["-c:v", "libvpx", "-deadline", "realtime", "-cpu-used", "6",
                  "-threads", "6", "-b:v", "3200k"])
        subprocess.run([
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
            "-f", "concat", "-safe", "0", "-i", "frames.ffconcat",
            "-itsoffset", f"{offset:.6f}", "-i", str(audio),
            "-map", "0:v:0", "-map", "1:a:0",
            "-vf", f"fps={_FPS},tpad=stop_mode=clone:stop_duration={length:.3f}",
            "-t", f"{length:.3f}", "-pix_fmt", "yuv420p",
            *codec, "-g", "50", "-c:a", "copy",
            str(path)
        ], cwd=folder, check=True, timeout=480,
           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    return path
