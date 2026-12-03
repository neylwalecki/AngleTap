// Settings and the post stay open together. Capture the request at the fetch boundary.
async function checkPromptJourney() {
  const saved = { agreed: true, voice: "Humor seco." };
  const requests = [];
  const citation = { type: "url_citation", start_index: 12, title: "Television Academy", url: "https://interviews.televisionacademy.com/shows/3rd-rock-from-the-sun" };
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
      if (body.tools) return Response.json({ status: "completed", output: [
        { type: "web_search_call", status: "completed" },
        { type: "message", content: [{ type: "output_text", text: "The sitcom follows aliens living as humans in Ohio.", annotations: [citation] }] },
      ] });
      const withSources = Boolean(JSON.parse(body.input[0].content[0].text).research);
      const options = [1, 2, 3].map(n => ({ label: "Test", text: "Option " + n, ...(withSources ? { sourceIds: [0] } : {}) }));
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
  check(settings.documentElement.lang === uiLanguage && control("heading").textContent === t("settings"), "Localized settings");
  const standard = control("instructionsText").value;
  const custom = "Escreva apenas observações com humor seco.";
  check(standard.length > 100 && control("instructionsText").readOnly && !settings.querySelector(".instructions").open, "Default prompt UI");
  scenario.value = "reply";
  render();
  await new Promise(resolve => setTimeout(resolve, 220));
  const panel = shadows.findLast(s => s.host.isConnected);
  const previousSend = mock.runtime.sendMessage;
  mock.runtime.sendMessage = async msg => ["generate", "research"].includes(msg.op)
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
  check(control("webSearch").value === "ask", "Default lookup policy");
  const source = panel.querySelector("textarea[maxlength='6000']");
  source.value = "they walk among us";
  const direction = panel.querySelector("textarea[maxlength='1000']");
  direction.value = "Pesquise sobre 3rd Rock from the Sun. Este perfil fala de UAPs. A foto dos alienígenas é a piada.";
  const before = requests.length;
  panel.querySelector(".primary").click();
  await new Promise(resolve => setTimeout(resolve, 20));
  const researched = requests.slice(before);
  check(researched.length === 2 && researched[0].tool_choice === "required" && !researched[1].tools, "Expected one search then one generation");
  const contextOf = request => JSON.parse(request.input[0].content[0].text);
  check(contextOf(researched[0]).post === "they walk among us" && !("draft" in contextOf(researched[0])), "Search scope");
  const citationLink = panel.querySelector(".sources a");
  check(citationLink?.href === citation.url && !citationLink.closest("button"), "Clickable source outside draft action");
  direction.value = "Deixa mais curto";
  const shorter = await round(".primary");
  check(!shorter.tools && contextOf(shorter).research.originalDirection.includes("UAPs") && contextOf(shorter).research.brief.includes("Ohio"), "Lost contextual research during rewrite");
  const editor = surface.querySelector("[contenteditable]");
  editor.focus();
  getSelection().collapse(editor, editor.childNodes.length);
  panel.querySelector(".choice").click();
  await new Promise(resolve => setTimeout(resolve, 50));
  const draft = surface.querySelector("[contenteditable]").textContent;
  check(draft.includes("Option 1") && !draft.includes("televisionacademy"), "Source leaked into draft");
  source.value = "Another post";
  check(!contextOf(await round(".primary")).research, "Research leaked to another reference");
  control("webSearch").value = "never";
  control("prefs").requestSubmit();
  await Promise.resolve();
  direction.value = "Pesquise sobre a série";
  check(!contextOf(await round(".primary")).research && saved.webSearch === "never", "Disabled search reached provider");
  mock.runtime.sendMessage = previousSend;
  frame.remove();
  delete window.promptFixture;
}
