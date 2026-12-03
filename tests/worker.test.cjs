const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const source = fs.readFileSync(
  require("node:path").join(__dirname, "../extension/background.js"),
  "utf8",
);

function harness() {
  let listener;

  const state = {
    prefs: { agreed: true, image: false, comments: false, voice: "Conversational" },
    sent: [],
    key: "sk-fixture-secret",
    contexts: [],
    creates: 0,
    panels: [],
    opened: [],
    micPermission: "prompt",
  };
  const base = "chrome-extension://" + "a".repeat(32) + "/";
  const chrome = {
    action: { onClicked: { addListener() {} } },
    commands: { onCommand: { addListener() {} } },
    runtime: {
      getContexts: async () => state.contexts,
      getURL: (path) => base + path,
      openOptionsPage: async () => {},
      onMessage: {
        addListener(fn) {
          listener = fn;
        },
      },
    },
    storage: {
      local: { get: async () => state.prefs },
    },
    sidePanel: {
      setOptions: async (options) => state.panels.push(options),
      open: async ({ tabId }) => state.opened.push(tabId),
    },
    offscreen: {
      async createDocument(options) {
        state.creates++;
        state.contexts.push(options);
      },
    },
  };
  const navigator = { permissions: { query: async () => ({ state: state.micPermission }) } };
  const provider = {
    importScripts() {}, profileKey: async () => state.key,
    saveKey: async () => ({ ready: true }),
    generateIdeas: async (msg) => { state.sent.push(msg); return { options: [] }; },
    transcribeAudio: async (audio) => { state.sent.push(audio); return { text: "Duas ideias" }; },
  };
  vm.runInNewContext(source, { chrome, navigator, URL, ...provider });
  return {
    state,
    base,
    send: (msg, sender) => new Promise((resolve) => listener(msg, sender, resolve)),
  };
}
const sender = {
  frameId: 0,
  documentId: "doc-1",
  tab: { id: 42 },
  url: "https://x.com/example/status/123",
};
test("site, consent and per-request context", async () => {
  const { state, send } = harness();
  const msg = { op: "generate", post: "Post", image: "url", comments: "comment", count: "auto" };
  await send(msg, sender);
  assert.equal(state.sent[0].comments, "");
  assert.equal(state.sent[0].image, "");
  assert.equal(state.sent[0].voice, "Conversational");
  state.prefs.agreed = false;
  assert.equal((await send(msg, sender)).error, "consent");
  state.prefs.agreed = true;
  assert.equal((await send(msg, { ...sender, url: "https://example.net" })).error, "request");
  assert.equal(state.sent.length, 1);
});
test("inline dictation reuses one recorder and only it can submit audio", async () => {
  const { state, send, base } = harness();
  await Promise.all([send({ op: "mic" }, sender), send({ op: "mic" }, sender)]);
  await send({ op: "mic" }, sender);
  assert.equal(state.creates, 1);
  assert.equal(state.contexts[0].reasons[0], "USER_MEDIA");
  const audio = { op: "transcribe", audio: "fixture" };
  assert.equal((await send(audio, sender)).error, "request");
  const voice = { url: base + "mic.html" };
  assert.equal((await send(audio, voice)).text, "Duas ideias");
  state.prefs.agreed = false;
  assert.equal((await send(audio, voice)).error, "consent");
  assert.equal((await send({ op: "mic" }, sender)).error, "consent");
  assert.equal(state.sent.length, 1);
});

test("photo consent and settings-only key changes", async () => {
  const { state, base, send } = harness();
  const images = ["photo1", "photo2", "photo3", "photo4"];
  const msg = { op: "generate", images };
  for (const [image, allPhotos, count] of [[false, true, 0], [true, false, 1], [true, true, 4]]) {
    Object.assign(state.prefs, { image, allPhotos });
    await send(msg, sender);
    assert.deepEqual(Array.from(state.sent.at(-1).images), images.slice(0, count));
  }
  const change = { op: "setKey", key: "sk-test-fixture" };
  assert.equal((await send(change, sender)).error, "request");
  assert.equal(state.sent.length, 3);
  assert.equal((await send(change, { url: base + "settings.html" })).ready, true);
});

test("only a request from the post opens its prepared microphone panel", async () => {
  const { state, send } = harness();
  const prepare = { op: "prepareMicAccess" };
  state.micPermission = "granted";
  assert.equal((await send(prepare, sender)).needsAccess, false);
  assert.equal(state.panels.length, 0);
  state.micPermission = "prompt";
  assert.equal((await send(prepare, sender)).needsAccess, true);
  assert.equal(state.panels[0].path, "mic-access.html?tab=42");
  assert.equal(state.panels[0].tabId, sender.tab.id);
  assert.equal(state.opened.length, 0);
  const open = { op: "openMicAccess" };
  assert.equal((await send(open, { ...sender, frameId: 1 })).error, "request");
  assert.equal((await send(open, sender)).ok, true);
  assert.deepEqual(state.opened, [sender.tab.id]);
  assert.equal(state.creates, 0);
});

test("settings returns only readiness and missing keys never call the provider", async () => {
  const { state, base, send } = harness();
  const settings = { url: base + "settings.html" };
  assert.equal(JSON.stringify(await send({ op: "status" }, settings)), '{"ready":true}');
  assert.equal((await send({ op: "status" }, sender)).error, "request");
  state.key = undefined;
  assert.equal((await send({ op: "status" }, settings)).error, "key");
  assert.equal((await send({ op: "generate" }, sender)).error, "key");
  assert.equal((await send({ op: "transcribe" }, { url: base + "mic.html" })).error, "key");
  assert.equal(state.sent.length, 0);
});
