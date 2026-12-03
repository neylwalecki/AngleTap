const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../extension/mic.js"), "utf8");
const settle = () => new Promise((resolve) => setImmediate(resolve));

function harness({ deny = false, pending, failOnce = false } = {}) {
  let connect, timeout;
  const state = { sent: [], stops: 0 };
  class Recorder {
    start() {
      this.state = "recording";
    }
    stop() {
      this.state = "inactive";
      this.ondataavailable({ data: new Blob([Uint8Array.of(26, 69, 223, 163)]) });
      this.onstop();
    }
  }
  vm.runInNewContext(source, {
    chrome: {
      runtime: {
        onConnect: {
          addListener(fn) {
            connect = fn;
          },
        },
        async sendMessage(msg) {
          state.sent.push(msg);
          if (failOnce && state.sent.length === 1) return { error: "network" };
          return { text: "Quero duas." };
        },
      },
    },
    navigator: {
      mediaDevices: {
        async getUserMedia() {
          if (deny) throw Object.assign(Error(), { name: "NotAllowedError" });
          if (pending) await pending;
          return {
            getTracks: () => [
              {
                stop() {
                  state.stops++;
                },
              },
            ],
          };
        },
      },
    },
    MediaRecorder: Recorder,
    Blob,
    Uint8Array,
    btoa,
    setTimeout(fn) {
      timeout = fn;
    },
    clearTimeout() {},
  });
  function open() {
    const messages = [];
    const port = {
      name: "angletap-dictation",
      sender: { frameId: 0, origin: "https://x.com" },
      onDisconnect: {
        addListener(fn) {
          port.disconnect = fn;
        },
      },
      onMessage: {
        addListener(fn) {
          port.send = fn;
        },
      },
      postMessage(msg) {
        messages.push(msg);
      },
      messages,
    };
    connect(port);
    return port;
  }
  return { state, open, expire: () => timeout() };
}
test("inline recording stops at the limit and transcribes only on request, including retry", async () => {
  const { state, open, expire } = harness({ failOnce: true });
  const editor = open();
  await settle();
  assert.equal(editor.messages.at(-1).phase, "recording");
  assert.equal(open().messages.at(-1).error, "micBusy");
  expire();
  assert.equal(editor.messages.at(-1).phase, "ready");
  assert.ok(state.stops);
  assert.equal(state.sent.length, 0);
  editor.send({ op: "finish" });
  await settle();
  assert.equal(editor.messages.at(-1).error, "network");
  editor.send({ op: "finish" });
  await settle();
  assert.equal(state.sent.at(-1).audio, "GkXfow==");
  assert.equal(editor.messages.at(-1).text, "Quero duas.");
  editor.disconnect();
});
test("finish while recording submits once and releases the device", async () => {
  const { state, open } = harness();
  const editor = open();
  await settle();
  editor.send({ op: "finish" });
  editor.send({ op: "finish" });
  await settle();
  assert.equal(state.sent.length, 1);
  assert.ok(state.stops);
  assert.equal(editor.messages.at(-1).text, "Quero duas.");
});
test("closing while awaiting permission releases late stream and sends nothing", async () => {
  let resolve;
  const { state, open } = harness({
    pending: new Promise((r) => {
      resolve = r;
    }),
  });
  const editor = open();
  editor.disconnect();
  resolve();
  await settle();
  assert.ok(state.stops);
  assert.equal(state.sent.length, 0);
  assert.equal(editor.messages.length, 0);
});
test("denial returns an actionable permission error", async () => {
  const { state, open } = harness({ deny: true });
  const editor = open();
  await settle();
  assert.equal(editor.messages.at(-1).error, "micPermission");
  assert.equal(state.sent.length, 0);
});
