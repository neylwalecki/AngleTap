importScripts("credentials.js", "instructions.js", "search-policy.js", "openai.js");
const extensionUrl = (path) => chrome.runtime.getURL(path);
function site(url) {
  try {
    return ["https://x.com", "https://www.linkedin.com"].includes(new URL(url).origin);
  } catch {
    return false;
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
  if (settings && msg.op === "setKey") return saveKey(msg.key);
  if (settings && msg.op === "status") return (await profileKey()) ? { ready: true } : { error: "key" };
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
    webSearch: "ask",
    voice: "",
    editorialInstructions: "",
    comments: false,
    image: false,
    allPhotos: false,
  });
  if (!prefs.agreed) return { error: "consent" };
  if (fromSite && ["generate", "research"].includes(msg.op)) {
    const images = Array.isArray(msg.images) ? msg.images : [msg.image].filter(Boolean);
    const key = await profileKey();
    if (!key) return { error: "key" };
    const permittedImages = prefs.image ? (prefs.allPhotos ? images : images.slice(0, 1)) : [];
    if (msg.op === "research") {
      const plan = webSearchPlan(prefs.webSearch, msg.direction, false, msg.previous);
      if (!plan) return {};
      return researchPost(msg, permittedImages, plan, key);
    }
    return generateIdeas({
      ...msg,
      voice: prefs.voice,
      editorialInstructions: prefs.editorialInstructions,
      comments: prefs.comments ? msg.comments : "",
      image: "",
      images: permittedImages,
      research: prefs.webSearch === "never" ? null : msg.research,
    }, key);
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
    const key = await profileKey();
    return key ? transcribeAudio(msg.audio, key) : { error: "key" };
  }
  return { error: "request" };
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  handle(msg, sender)
    .then(reply)
    .catch(() => reply({ error: "request" }));
  return true;
});
