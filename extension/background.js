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
async function handle(msg, sender) {
  const settings = sender.url === extensionUrl("settings.html");
  const fromSite = sender.frameId === 0 && site(sender.url) && sender.tab?.id != null;
  const micUrl = extensionUrl("mic.html");
  if (settings && msg.op === "status") return native({ op: "status" });
  if (fromSite && msg.op === "settings") {
    await chrome.runtime.openOptionsPage();
    return {};
  }
  const prefs = await chrome.storage.local.get({
    agreed: false,
    voice: "",
    comments: false,
    image: false,
  });
  if (!prefs.agreed) return { error: "consent" };
  if (fromSite && msg.op === "generate") {
    return native({
      ...msg,
      voice: prefs.voice,
      comments: prefs.comments ? msg.comments : "",
      image: prefs.image ? msg.image : "",
    });
  }
  if (fromSite && msg.op === "mic") {
    const pending = await chrome.storage.session.get(null);
    const expired = Object.keys(pending).filter(
      (k) => k.startsWith("mic:") && pending[k].expires < Date.now(),
    );
    if (expired.length) await chrome.storage.session.remove(expired);
    const token = crypto.randomUUID();
    const tag = "mic:" + token;
    const target = {
      tabId: sender.tab.id,
      editor: msg.editor,
      documentId: sender.documentId,
      expires: Date.now() + 180000,
    };
    await chrome.storage.session.set({ [tag]: target });
    try {
      await chrome.windows.create({
        type: "popup",
        width: 430,
        height: 355,
        url: micUrl + "#" + token,
      });
    } catch {
      await chrome.storage.session.remove(tag);
      return { error: "request" };
    }
    return {};
  }
  if (sender.url?.split("#")[0] === micUrl && typeof msg.token === "string") {
    const tag = "mic:" + msg.token;
    const target = (await chrome.storage.session.get(tag))[tag];
    if (!target || target.expires < Date.now()) return { error: "context" };
    if (msg.op === "micReady") return { ok: true };
    if (msg.op === "discard") {
      await chrome.storage.session.remove(tag);
      return {};
    }
    if (msg.op === "transcribe") {
      const result = await native({ op: "transcribe", audio: msg.audio });
      if (result.error) return result;
      if (!(await chrome.storage.session.get(tag))[tag]) return { error: "context" };
      try {
        const reply = await chrome.tabs.sendMessage(
          target.tabId,
          { op: "dictated", editor: target.editor, text: result.text },
          { documentId: target.documentId },
        );
        if (!reply?.ok) return { error: "context", text: result.text };
      } catch {
        return { error: "context", text: result.text };
      }
      await chrome.storage.session.remove(tag);
      return { ok: true };
    }
  }
  return { error: "request" };
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  handle(msg, sender)
    .then(reply)
    .catch(() => reply({ error: "request" }));
  return true;
});
