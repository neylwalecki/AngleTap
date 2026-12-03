const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../extension/mic.js"), "utf8");

function recorderPage(deny = false) {
  const elements = new Map();
  const state = { messages: [], stopped: false, closed: false };
  const element = (id) => {
    if (!elements.has(id)) elements.set(id, {});
    return elements.get(id);
  };
  class Recorder {
    constructor() {
      this.state = "inactive";
    }
    start() {
      this.state = "recording";
    }
    stop() {
      this.state = "inactive";
      this.ondataavailable({ data: new Blob([Uint8Array.from([26, 69, 223, 163])]) });
      this.onstop();
    }
  }
  vm.runInNewContext(source, {
    document: { getElementById: element, documentElement: {} },
    location: { hash: "#test-token" },
    window: {
      close() {
        state.closed = true;
      },
      addEventListener() {},
    },
    navigator: {
      mediaDevices: {
        async getUserMedia() {
          if (deny) throw Error("denied");
          return {
            getTracks() {
              return [
                {
                  stop() {
                    state.stopped = true;
                  },
                },
              ];
            },
          };
        },
      },
    },
    chrome: {
      runtime: {
        async sendMessage(msg) {
          if (msg.op !== "micReady") state.messages.push(msg);
          return { ok: true };
        },
      },
    },
    MediaRecorder: Recorder,
    Blob,
    Uint8Array,
    btoa,
    setTimeout,
    clearTimeout,
    pt: true,
    tr: (br) => br,
    errorText: String,
  });
  return { element, state };
}
test("record and stop release the mic; audio is sent only on explicit send", async () => {
  const { element, state } = recorderPage();
  const button = element("record");
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(state.messages.length, 0);
  await button.onclick();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(state.stopped, true);
  assert.equal(state.messages[0].op, "transcribe");
  assert.equal(state.messages[0].audio, "GkXfow==");
  assert.equal(state.closed, true);
});
test("cancel discards the recording; denial allows typing back at the post", async () => {
  const { element, state } = recorderPage();
  await new Promise((resolve) => setImmediate(resolve));
  element("cancel").onclick();
  assert.equal(state.stopped, true);
  assert.deepEqual(
    state.messages.map((m) => m.op),
    ["discard"],
  );
  const denied = recorderPage(true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(denied.element("status").textContent, /Microfone indisponível/);
  assert.equal(denied.state.messages.length, 0);
});
