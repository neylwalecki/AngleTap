// Settings and the post stay open together. Capture the request at the fetch boundary.
async function checkPromptJourney() {
  const saved = { agreed: true, voice: "Humor seco." };
  const requests = [];
  window.promptFixture = {
    storage: { local: {
      async get(defaults) { return { ...defaults, ...saved }; },
      async set(values) { Object.assign(saved, values); },
      async remove(name) { delete saved[name]; },
    } },
    runtime: {
      getURL: path => "chrome-extension://fixture/" + path,
      sendMessage: async () => ({ ready: true }),
      onMessage: { addListener() {} },
    },
    action: { onClicked: { addListener() {} } },
    commands: { onCommand: { addListener() {} } },
    async fetch(url, init) {
      const body = JSON.parse(init.body);
      requests.push(body);
      const options = [1, 2, 3].map(n => ({ label: "Test", text: "Option " + n }));
      return Response.json({ status: "completed", output: [{ content: [
        { type: "output_text", text: JSON.stringify({ options }) },
      ] }] });
    },
  };
  const frame = document.createElement("iframe");
  async function openSettings() {
    const loaded = new Promise(resolve => { frame.onload = resolve; });
    frame.src = "../extension/settings.html";
    document.body.append(frame);
    await loaded;
    return frame.contentDocument;
  }
  const check = (ok, message) => { if (!ok) throw Error(message); };
  let settings = await openSettings();
  const control = id => settings.getElementById(id);
  const standard = control("instructionsText").value;
  const custom = "Escreva apenas observações com humor seco.";
  check(standard.length > 100 && control("instructionsText").readOnly && !settings.querySelector(".instructions").open, "Default prompt UI");
  scenario.value = "reply";
  render();
  await new Promise(resolve => setTimeout(resolve, 220));
  const panel = shadows.findLast(s => s.host.isConnected);
  const previousSend = mock.runtime.sendMessage;
  mock.runtime.sendMessage = async msg => msg.op === "generate"
    ? frame.contentWindow.handle(msg, { url: "https://x.com/example/status/123", frameId: 0, tab: { id: 1 } })
    : previousSend(msg);
  async function round(selector) {
    const before = requests.length;
    panel.querySelector(selector).click();
    await new Promise(resolve => setTimeout(resolve, 10));
    check(requests.length === before + 1, "Expected exactly one request");
    return requests.at(-1);
  }
  check((await round(".trigger")).instructions.includes(standard), "First round used wrong default");
  settings.querySelector("summary").click();
  control("editInstructions").click();
  control("instructionsText").value = custom;
  control("saveInstructions").click();
  await Promise.resolve();
  const body = await round(".primary");
  check(body.instructions.includes(custom) && !body.instructions.includes(standard), "Next round missed saved prompt");
  check(body.text.format.strict && body.instructions.includes("Write every comment in English"), "Protocol or language lost");
  frame.remove();
  settings = await openSettings();
  check(control("instructionsText").value === custom && !control("resetInstructions").hidden, "Custom prompt lost on reopen");
  settings.querySelector("summary").click();
  control("resetInstructions").click();
  control("cancelInstructions").click();
  check(control("instructionsText").value === custom, "Cancel discarded the saved prompt");
  control("resetInstructions").click();
  control("saveInstructions").click();
  await Promise.resolve();
  const restored = await round(".primary");
  check(restored.instructions.includes(standard) && !restored.instructions.includes(custom), "Restored prompt missing from next request");
  check(!("editorialInstructions" in saved) && saved.voice === "Humor seco.", "Restore changed other preferences or pinned the default");
  mock.runtime.sendMessage = previousSend;
  frame.remove();
  delete window.promptFixture;
}
