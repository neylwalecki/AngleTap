// A port belongs to one editor. Closing that editor releases its microphone and take.
let activePort;
chrome.runtime.onConnect.addListener((port) => {
  if (
    port.name !== "angletap-dictation" ||
    port.sender?.frameId !== 0 ||
    !["https://x.com", "https://www.linkedin.com"].includes(port.sender?.origin)
  )
    return;
  if (activePort) {
    port.postMessage({ error: "micBusy" });
    return;
  }
  activePort = port;
  let stream, recorder, timer, take;
  let chunks = [];
  let finishRequested = false;
  let sending = false;
  const connected = () => activePort === port;
  function release() {
    clearTimeout(timer);
    if (recorder?.state === "recording") recorder.stop();
    stream?.getTracks().forEach((track) => track.stop());
  }
  port.onDisconnect.addListener(() => {
    if (connected()) activePort = null;
    release();
    chunks = [];
    take = null;
  });
  async function transcribe() {
    if (!take || sending) return;
    sending = true;
    port.postMessage({ phase: "transcribing" });
    try {
      const bytes = new Uint8Array(await take.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i += 8192)
        binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      if (!connected()) return;
      const result = await chrome.runtime.sendMessage({ op: "transcribe", audio: btoa(binary) });
      if (!connected()) return;
      if (result?.text) port.postMessage({ text: result.text });
      else port.postMessage({ phase: "ready", error: result?.error || "audio" });
    } catch {
      if (connected()) port.postMessage({ phase: "ready", error: "host" });
    } finally {
      sending = false;
    }
  }
  port.onMessage.addListener((msg) => {
    if (msg.op !== "finish") return;
    if (recorder?.state === "recording") {
      finishRequested = true;
      release();
    } else if (take) {
      transcribe();
    }
  });
  async function start() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!connected()) {
        release();
        return;
      }
      recorder = new MediaRecorder(stream, {
        mimeType: "audio/webm;codecs=opus",
        audioBitsPerSecond: 32000,
      });
      recorder.ondataavailable = (event) => {
        if (connected() && event.data.size) chunks.push(event.data);
      };
      recorder.onstop = () => {
        release();
        if (!connected()) return;
        take = new Blob(chunks, { type: "audio/webm" });
        chunks = [];
        if (finishRequested) transcribe();
        else port.postMessage({ phase: "ready" });
      };
      recorder.start();
      port.postMessage({ phase: "recording" });
      timer = setTimeout(release, 45000);
    } catch (err) {
      release();
      if (connected())
        port.postMessage({ error: err.name === "NotAllowedError" ? "micPermission" : "micDevice" });
    }
  }
  start();
});
