const HOST = "org.angletap.assistant";
const extensionUrl = (path) => chrome.runtime.getURL(path);
function site(url) {
  try {
    return ["https://x.com", "https://www.linkedin.com"].includes(new URL(url).origin);
  } catch {
    return false;
  }
}
async function native(message) {
  try {
    return await chrome.runtime.sendNativeMessage(HOST, message);
  } catch {
    return { error: "host" };
  }
}
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command === "open-angletap" && tab?.id) {
    await chrome.tabs.sendMessage(tab.id, { op: "open" }).catch(() => {});
  }
});
let creatingRecorder;
async function prepareRecorder() {
  if (!creatingRecorder) {
    creatingRecorder = (async () => {
      const contexts = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"] });
      if (!contexts.length) {
        await chrome.offscreen.createDocument({
          url: "mic.html",
          reasons: ["USER_MEDIA"],
          justification: "Record a spoken direction while its AngleTap editor is open.",
        });
      }
    })().finally(() => {
      creatingRecorder = null;
    });
  }
  await creatingRecorder;
}
async function handle(msg, sender) {
  const settings = sender.url === extensionUrl("settings.html");
  const fromSite = sender.frameId === 0 && site(sender.url) && sender.tab?.id != null;
  if (settings && msg.op === "setKey") return native({ op: "setKey", key: msg.key });
  if (settings && msg.op === "status") return native({ op: "status" });
  // Open directly from the card's click, before an await loses user activation.
  if (fromSite && msg.op === "openMicAccess") {
    await chrome.sidePanel.open({ tabId: sender.tab.id });
    return { ok: true };
  }
  if (fromSite && msg.op === "settings") {
    await chrome.runtime.openOptionsPage();
    return {};
  }
  const prefs = await chrome.storage.local.get({
    agreed: false,
    voice: "",
    comments: false,
    image: false,
    allPhotos: false,
  });
  if (!prefs.agreed) return { error: "consent" };
  if (fromSite && msg.op === "generate") {
    const images = Array.isArray(msg.images) ? msg.images : [msg.image].filter(Boolean);
    return native({
      ...msg,
      voice: prefs.voice,
      comments: prefs.comments ? msg.comments : "",
      image: "",
      images: prefs.image ? (prefs.allPhotos ? images : images.slice(0, 1)) : [],
    });
  }
  if (fromSite && msg.op === "prepareMicAccess") {
    const permission = await navigator.permissions?.query({ name: "microphone" }).catch(() => null);
    const needsAccess = msg.retry === true || permission?.state !== "granted";
    if (needsAccess) {
      const tabId = sender.tab.id;
      await chrome.sidePanel.setOptions({ tabId, path: "mic-access.html?tab=" + tabId, enabled: true });
    }
    return { needsAccess: Boolean(needsAccess) };
  }
  if (fromSite && msg.op === "mic") {
    await prepareRecorder();
    return { ok: true };
  }
  if (sender.url === extensionUrl("mic.html") && msg.op === "transcribe") {
    return native({ op: "transcribe", audio: msg.audio });
  }
  return { error: "request" };
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  handle(msg, sender)
    .then(reply)
    .catch(() => reply({ error: "request" }));
  return true;
});
