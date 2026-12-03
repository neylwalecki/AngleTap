(async () => {
  const result = document.querySelector("#result");
  const wait = (ms = 240) => new Promise((r) => setTimeout(r, ms));
  const check = (valid, why) => {
    if (!valid) throw Error(why);
  };
  const current = () => shadows.findLast((s) => s.host.isConnected);
  const editor = () => surface.querySelector('[contenteditable="true"]');
  const btn = (shadow, cls) => shadow.querySelector(cls);
  try {
    for (const mode of ["quote", "reply", "comment"]) {
      scenario.value = mode;
      render();
      await wait();
      const shadow = current();
      check(shadow, "Missing trigger for " + mode);
      btn(shadow, ".trigger").click();
      check(!shadow.querySelector(".progress").hidden && btn(shadow, ".primary").disabled, "Initial loading");
      await wait();
      check(shadow.querySelector(".progress").hidden && !btn(shadow, ".primary").disabled, "Loading completed");
      const req = requests.at(-1);
      check(
        req.mode === mode && req.language === (mode === "comment" ? "pt-BR" : "en"),
        "Wrong target or language: " + mode,
      );
      check(
        req.post.includes(mode === "comment" ? "desenho" : "cryptography"),
        "Wrong post: " + mode,
      );
      check(Boolean(req.comments) === (mode === "comment"), "Conversation scope");
      const choices = () => shadow.querySelectorAll(".choice");
      check(choices().length === 3, "Missing initial angles");
      const before = editor().innerText;
      choices()[0].click();
      check(
        editor()
          .innerText.toLowerCase()
          .includes(mode === "comment" ? "detalhe" : "post-quantum"),
        "First insert " + mode + ": " + editor().innerText,
      );
      choices()[1].click();
      check(editor().innerText.includes(mode === "comment" ? "momento" : "group"), "Swap");
      btn(shadow, ".foot button").click();
      check(
        (editor().innerHTML === "<br>" ? "" : editor().innerText) === before,
        "Restore " +
          mode +
          " expected=" +
          JSON.stringify(before) +
          " got=" +
          JSON.stringify(editor().innerText),
      );
      const direction = shadow.querySelector(".compose textarea");
      direction.value = "quero falar dos detalhes";
      const n = shadow.querySelectorAll("select")[1];
      n.value = "2";
      btn(shadow, ".primary").click();
      check(!shadow.querySelector(".progress").hidden && choices().length === 3, "Refinement progress and previous ideas");
      editor().textContent = "Minha edição durante a geração";
      await wait();
      check(
        choices().length === 2 && requests.at(-1).direction === direction.value,
        "Text refinement",
      );
      choices()[0].click();
      const confirm = shadow.querySelector(".panel > div:last-child");
      check(!confirm.hidden && editor().innerText.includes("Minha edição"), "Late edit protected");
      confirm.querySelector("button").click();
      btn(shadow, ".foot button").click();
      check(editor().innerText.includes("Minha edição"), "Late edit recovered");
      const send = mock.runtime.sendMessage;
      mock.runtime.sendMessage = async (msg) => msg.op === "mic" ? { ok: true } : send(msg);
      let voiceListener;
      let disconnected = false;
      mock.runtime.connect = () => ({
        onMessage: { addListener(fn) { voiceListener = fn; } },
        onDisconnect: { addListener() {} },
        postMessage(msg) { if (msg.op === "finish") voiceListener({ phase: "transcribing" }); },
        disconnect() { disconnected = true; },
      });
      btn(shadow, ".icon").click();
      await wait(1);
      voiceListener({ phase: "recording" });
      check(btn(shadow, ".icon").classList.contains("mic-active"), "Recording status");
      btn(shadow, ".icon").click();
      check(btn(shadow, ".icon").disabled && btn(shadow, ".primary").disabled, "Transcribing status");
      voiceListener({ text: "Quero duas novas opções." });
      check(disconnected && direction.value.includes("duas novas"), "Inline transcript restored to its editor");
      n.value = "auto";
      btn(shadow, ".primary").click();
      await wait();
      check(choices().length === 2, "Spoken count");
      mock.runtime.sendMessage = async () => ({ error: "quota" });
      btn(shadow, ".primary").click();
      await wait();
      check(
        choices().length === 2 && editor().innerText.includes("Minha edição"),
        "Failure recovery",
      );
      mock.runtime.sendMessage = send;
      const languages = shadow.querySelectorAll("select")[0];
      languages.value = "pt-BR";
      btn(shadow, ".primary").click();
      await wait();
      check(requests.at(-1).language === "pt-BR", "Language override");
      if (mode === "quote") {
        const oldRequests = requests.length;
        btn(shadow, ".primary").click();
        scenario.value = "reply";
        render();
        await wait();
        check(
          !shadow.host.isConnected &&
            !current().querySelector(".choice") &&
            requests.length === oldRequests + 1,
          "Stale suggestions crossed editors",
        );
      }
    }
    // Edited X posts link their timestamp to /history, and clip the editable row.
    site.hostname = "x.com";
    site.pathname = "/Cloudflare/status/123";
    const post = '<article data-testid="tweet"><a href="/Cloudflare/status/123/history"><time>Edited</time></a><p lang="en" data-testid="tweetText">Edited Cloudflare post</p></article>';
    const composer = '<div style="overflow:hidden;height:36px"><div data-testid="tweetTextarea_0RichTextInputContainer"><div contenteditable="true" data-testid="tweetTextarea_0">Draft</div></div></div><div><div data-testid="toolBar">Toolbar</div></div>';
    for (const inDialog of [false, true]) {
      surface.innerHTML = inDialog ? '<section role="dialog">' + post + composer + '</section>' : post + composer;
      await wait();
      const shadow = current();
      check(shadow && shadow.host.nextElementSibling?.dataset.testid === "toolBar", "Missing toolbar trigger");
      const trigger = btn(shadow, ".trigger");
      trigger.scrollIntoView({block:"center"});
      const rect = trigger.getBoundingClientRect();
      check(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === shadow.host, "Trigger clipped");
      trigger.click();
      await wait();
      check(requests.at(-1).post === "Edited Cloudflare post" && requests.at(-1).mode === "reply", "Edited reply target");
      const option = btn(shadow,".choice");
      option.scrollIntoView({block:"center"});
      const choiceRect = option.getBoundingClientRect();
      check(document.elementFromPoint(choiceRect.x + 5, choiceRect.y + 5) === shadow.host, "Panel clipped");
    }
    // X owns the compact reply row. A press inside it can expand the composer
    // and replace the pressed element before the browser dispatches its click.
    surface.innerHTML = post + '<div data-testid="inline_reply_offscreen">' +
      '<div style="display:flex;align-items:center;padding:0 16px 0 48px">' +
      '<div style="display:flex;flex:1"><div data-testid="tweetTextarea_0_label" style="flex:1">' +
      '<div contenteditable="true" data-testid="tweetTextarea_0">Draft</div></div></div>' +
      '<button disabled>Reply</button></div></div>';
    const inlineReply = surface.querySelector('[data-testid="inline_reply_offscreen"]');
    function expandNativeReply() {
      if (inlineReply.querySelector('[data-testid="toolBar"]')) return;
      const row = inlineReply.firstElementChild;
      row.style.display = "block";
      row.lastElementChild.remove();
      const toolbar = document.createElement("div");
      toolbar.dataset.testid = "toolBar";
      row.append(toolbar);
    }
    inlineReply.addEventListener("pointerdown", expandNativeReply, true);
    editor().addEventListener("focus", expandNativeReply);
    await wait();
    const inline = current();
    const trigger = btn(inline, ".trigger");
    const beforeRequests = requests.length;
    const left = () => trigger.getBoundingClientRect().left;
    const compactLeft = left();
    trigger.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    trigger.click();
    await wait();
    check(!inlineReply.querySelector('[data-testid="toolBar"]'), "First press activated X instead of AngleTap");
    check(!btn(inline, ".panel").hidden && inline.querySelectorAll(".choice").length === 3, "First click did not open ideas");
    check(requests.length === beforeRequests + 1 && requests.at(-1).post === "Edited Cloudflare post", "First click request");
    check(Math.abs(compactLeft - editor().getBoundingClientRect().left) < 2, "Compact trigger misaligned");
    btn(inline, ".choice").click();
    await wait();
    check(inlineReply.querySelector('[data-testid="toolBar"]') && editor().innerText.toLowerCase().includes("post-quantum"), "Insert into expanding X editor");
    check(current() === inline && !btn(inline, ".panel").hidden, "Panel lost on expansion");
    check(btn(inline, ".ref-value").textContent === "@Cloudflare", "Reference author");
    btn(inline, ".reference").click();
    check(!btn(inline, ".source").hidden, "Source disclosure");
    btn(inline, ".tools button:last-child").click();
    check(Math.abs(left() - compactLeft) < 2, "Trigger moved on expansion");
    onPreferenceChange({ iconOnly: { newValue: true } }, "local");
    check(trigger.classList.contains("compact") && trigger.offsetWidth <= 40 && trigger.getAttribute("aria-label"), "Compact launcher");
    trigger.click();
    check(!btn(inline, ".panel").hidden, "Icon-only launcher did not reopen panel");
    check(requests.length === beforeRequests + 1, "Expansion repeated generation");
    result.dataset.qa = "PASS";
    result.textContent = "PASS";
  } catch (e) {
    result.textContent = e.message;
  }
})();
