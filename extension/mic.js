const $ = (id) => document.getElementById(id);
const token = location.hash.slice(1);
document.documentElement.lang = pt ? "pt-BR" : "en";
$("heading").textContent = tr("Ditar uma orientação", "Dictate a direction");
$("hint").textContent = tr(
  "Grave até 45 segundos. Ao enviar, a OpenAI transcreve o áudio. Você pode editar o texto no post antes de pedir ideias.",
  "Record up to 45 seconds. On send, OpenAI transcribes the audio. Edit the text back at the post before requesting ideas.",
);
const record = $("record"),
  status = $("status");
record.textContent = tr("Começar gravação", "Start recording");
$("cancel").textContent = tr("Cancelar", "Cancel");
let stream,
  recorder,
  chunks = [],
  timer,
  take,
  cancelled = false,
  sendOnStop = false;
const stopTracks = () => stream?.getTracks().forEach((t) => t.stop());
function stop() {
  clearTimeout(timer);
  if (recorder?.state === "recording") recorder.stop();
  stopTracks();
}
async function encode(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let str = "";
  for (let i = 0; i < bytes.length; i += 8192)
    str += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(str);
}
record.onclick = async () => {
  if (recorder?.state === "recording") {
    sendOnStop = true;
    record.disabled = true;
    stop();
    return;
  }
  record.disabled = true;
  if (take) {
    status.textContent = tr("Transcrevendo…", "Transcribing…");
    try {
      const reply = await chrome.runtime.sendMessage({
        op: "transcribe",
        token,
        audio: await encode(take),
      });
      if (reply.ok) {
        window.close();
        return;
      }
      status.textContent = errorText(reply.error);
      if (reply.text) {
        $("recovery").hidden = false;
        $("recovery").value = reply.text;
        status.textContent = tr(
          "A orientação não coube ou o editor foi fechado. Copie o texto aqui.",
          "The direction did not fit or the editor closed. Copy it here.",
        );
        take = null;
        return;
      }
    } catch {
      status.textContent = errorText("network");
    }
    record.disabled = false;
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (cancelled) {
      stopTracks();
      return;
    }
    recorder = new MediaRecorder(stream, {
      mimeType: "audio/webm;codecs=opus",
      audioBitsPerSecond: 32000,
    });
    chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onstop = async () => {
      clearTimeout(timer);
      stopTracks();
      if (cancelled) return;
      take = new Blob(chunks, { type: "audio/webm" });
      chunks = [];
      status.textContent = tr(
        "Gravação pronta. Envie para transcrever.",
        "Recording ready. Send to transcribe.",
      );
      record.textContent = tr("Enviar para transcrever", "Send for transcription");
      record.disabled = false;
      if (sendOnStop) await record.onclick();
    };
    recorder.start();
    record.disabled = false;
    record.textContent = tr("Concluir e transcrever", "Finish and transcribe");
    status.textContent = tr("Gravando…", "Recording…");
    timer = setTimeout(stop, 45000);
  } catch {
    stopTracks();
    status.textContent = tr(
      "Microfone indisponível. Confira a permissão ou volte ao post para digitar.",
      "Microphone unavailable. Check permission or type at the post.",
    );
    record.disabled = false;
  }
};
$("cancel").onclick = () => {
  cancelled = true;
  stop();
  chrome.runtime.sendMessage({ op: "discard", token }).catch(() => {});
  window.close();
};
window.addEventListener("pagehide", () => {
  cancelled = true;
  stop();
});

async function openRecording() {
  record.disabled = true;
  const ready = await chrome.runtime.sendMessage({ op: "micReady", token }).catch(() => ({}));
  if (!ready.ok) {
    status.textContent = errorText("context");
    return;
  }
  if (!cancelled) await record.onclick();
}
openRecording();
