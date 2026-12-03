// The visible extension page prompts beside the post. Its port belongs to
// the requesting editor and closes if that editor cancels or navigates away.
document.documentElement.lang = pt ? "pt-BR" : "en";
document.getElementById("title").textContent = tr("Microfone para ditado", "Microphone for dictation");
const message = document.getElementById("message");
const tabId = Number(new URLSearchParams(location.search).get("tab"));
const port = chrome.tabs.connect(tabId, { frameId: 0, name: "angletap-mic-access" });
let connected = true;
port.onDisconnect.addListener(() => {
  connected = false;
  if (chrome.sidePanel.close) chrome.sidePanel.close({ tabId }).catch(() => window.close());
  else window.close();
});
port.onMessage.addListener(async ({ request }) => {
  if (!request) return;
  message.textContent = tr("Permita o uso do microfone no aviso do Chrome para iniciar o ditado.", "Allow microphone access in Chrome to start dictating.");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    if (connected) port.postMessage({ granted: true });
  } catch (err) {
    if (connected) port.postMessage({ error: err.name === "NotAllowedError" ? "micPermission" : "micDevice" });
  }
});
