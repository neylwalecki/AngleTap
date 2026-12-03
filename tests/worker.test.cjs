const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const { webcrypto } = require("node:crypto");
const source = fs.readFileSync(
  require("node:path").join(__dirname, "../extension/background.js"),
  "utf8",
);

function harness() {
  let listener;
  const session = {};
  const state = {
    prefs: { agreed: true, image: false, comments: false, voice: "Conversational" },
    sent: [],
    routed: [],
  };
  const base = "chrome-extension://" + "a".repeat(32) + "/";
  const chrome = {
    action: { onClicked: { addListener() {} } },
    commands: { onCommand: { addListener() {} } },
    runtime: {
      getURL: (path) => base + path,
      openOptionsPage: async () => {},
      onMessage: {
        addListener(fn) {
          listener = fn;
        },
      },
      async sendNativeMessage(host, msg) {
        state.sent.push(msg);
        return msg.op === "transcribe" ? { text: "Duas ideias" } : { ready: true };
      },
    },
    storage: {
      local: { get: async () => state.prefs },
      session: {
        async set(data) {
          Object.assign(session, data);
        },
        async get(k) {
          return k === null ? session : { [k]: session[k] };
        },
        async remove(k) {
          for (const id of [].concat(k)) delete session[id];
        },
      },
    },
    tabs: {
      async sendMessage(id, msg, opts) {
        state.routed.push({ id, msg, opts });
        return { ok: true };
      },
    },
    windows: {
      async create(opts) {
        state.window = opts.url;
      },
    },
  };
  vm.runInNewContext(source, { chrome, URL, crypto: webcrypto, Date });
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
test("dictation is routed once to the originating document and editor", async () => {
  const { state, send, base } = harness();
  await send({ op: "mic", editor: "compose-7" }, sender);
  const token = new URL(state.window).hash.slice(1);
  const voice = { url: base + "mic.html#" + token };
  const result = await send({ op: "transcribe", token, audio: "fake" }, voice);
  assert.equal(result.ok, true);
  assert.equal(state.routed[0].id, 42);
  assert.equal(state.routed[0].opts.documentId, "doc-1");
  assert.equal(state.routed[0].msg.editor, "compose-7");
  assert.equal(state.routed[0].msg.text, "Duas ideias");
  assert.equal((await send({ op: "transcribe", token, audio: "fake" }, voice)).error, "context");
});
test("discarded dictation cannot consume a transcription call", async () => {
  const { state, send, base } = harness();
  await send({ op: "mic", editor: "compose-7" }, sender);
  const token = new URL(state.window).hash.slice(1);
  const voice = { url: base + "mic.html#" + token };
  await send({ op: "discard", token }, voice);
  assert.equal((await send({ op: "transcribe", token, audio: "fake" }, voice)).error, "context");
  assert.equal(state.sent.length, 0);
});
