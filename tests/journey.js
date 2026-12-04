(async () => {
  const result = document.querySelector("#result");
  const wait = (ms = 240) => new Promise((r) => setTimeout(r, ms));
  const check = (valid, why) => {
    if (!valid) throw Error(why);
  };
  const current = () => shadows.findLast((s) => s.host.isConnected);
  const editor = () => surface.querySelector('[contenteditable="true"]');
  const btn = (shadow, cls) => shadow.querySelector(cls);
  function selectText(node, start, end = start) {
    editor().focus();
    getSelection().setBaseAndExtent(node, start, node, end);
    document.dispatchEvent(new Event("selectionchange"));
  }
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
      check(req.ui === uiLanguage && shadow.querySelector(".primary").textContent === t("getIdeas"), "Localized composer");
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
      const idea = (choice) => choice.lastChild.textContent;
      if (before) {
        choices()[0].click();
        check(editor().innerText === before && btn(shadow, ".foot button").hidden, "Unknown caret protected");
        selectText(editor().firstChild, before.length);
      }
      choices()[0].click();
      await wait(1);
      const one = (before ? before + " " : "") + idea(choices()[0]);
      check(editor().innerText === one, "First insert: " + mode);
      choices()[1].click();
      await wait(1);
      check(editor().innerText === one + " " + idea(choices()[1]), "Append: " + mode);
      btn(shadow, ".foot button").click();
      await wait(1);
      check(editor().innerText === one && btn(shadow, ".foot button").hidden, "Undo only last insert: " + mode);

      editor().textContent = "Gostei desse ponto.";
      selectText(editor().firstChild, 7, 12);
      choices()[2].focus(); // Keyboard focus leaves the editor.
      choices()[2].click();
      await wait(1);
      check(editor().innerText === "Gostei " + idea(choices()[2]) + " ponto.", "Replace selection");
      editor().append(" Depois eu reviso.");
      btn(shadow, ".foot button").click();
      await wait(1);
      check(editor().innerText === "Gostei desse ponto. Depois eu reviso.", "Selective undo kept later edits");
      selectText(editor().firstChild, 0);
      choices()[0].click();
      await wait(1);
      check(editor().innerText.startsWith(idea(choices()[0]) + " Gostei"), "Prepend idea");

      const direction = shadow.querySelector(".compose textarea");
      if (mode === "reply") {
        const keyEvents = ["keydown", "keypress", "keyup"];
        const pageKeys = [];
        const recordShortcut = (event) => {
          if (event.key.toLowerCase() === "n") pageKeys.push(event.type);
        };
        for (const type of keyEvents) document.addEventListener(type, recordShortcut);
        const ideasBeforeTyping = [...choices()].map(idea);
        direction.focus();
        for (const key of "Novo tom nesse ponto") {
          const init = { key, bubbles: true, composed: true, cancelable: true };
          for (const type of keyEvents) {
            check(direction.dispatchEvent(new KeyboardEvent(type, init)), "Typing was canceled");
            if (type === "keypress") document.execCommand("insertText", false, key);
          }
        }
        check(pageKeys.length === 0, "Direction activated the page's N shortcut: " + pageKeys);
        check(direction.value === "Novo tom nesse ponto" && shadow.activeElement === direction, "Direction lost text or focus");
        check(!btn(shadow, ".panel").hidden && JSON.stringify([...choices()].map(idea)) === JSON.stringify(ideasBeforeTyping), "Typing lost the current ideas");
        surface.dispatchEvent(new KeyboardEvent("keydown", { key: "n", bubbles: true }));
        check(pageKeys.join() === "keydown", "Page shortcut outside AngleTap was blocked");
        for (const type of keyEvents) document.removeEventListener(type, recordShortcut);
      } else {
        direction.value = "quero falar dos detalhes";
      }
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
      const lateEdit = editor().innerText;
      selectText(editor().firstChild, lateEdit.length);
      choices()[0].click();
      await wait(1);
      check(editor().innerText === lateEdit + " " + idea(choices()[0]), "Late edit retained");
      btn(shadow, ".foot button").click();
      await wait(1);
      check(editor().innerText === lateEdit, "Late edit recovered");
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
      '<div contenteditable="true" data-testid="tweetTextarea_0"></div></div></div>' +
      '<button data-testid="tweetButtonInline" disabled>Reply</button></div></div>';
    const inlineReply = surface.querySelector('[data-testid="inline_reply_offscreen"]');
    function expandNativeReply() {
      if (inlineReply.querySelector('[data-testid="toolBar"]')) return;
      const row = inlineReply.firstElementChild;
      row.style.display = "block";
      const reply = row.lastElementChild;
      const toolbar = document.createElement("div");
      toolbar.dataset.testid = "toolBar";
      toolbar.style.cssText = "display:flex;justify-content:flex-end;align-items:center";
      toolbar.append(document.createElement("span"), reply);
      row.append(toolbar);
    }
    inlineReply.addEventListener("pointerdown", expandNativeReply, true);
    editor().addEventListener("focus", expandNativeReply);
    await wait();
    const inline = current();
    const trigger = btn(inline, ".trigger");
    const beforeRequests = requests.length;
    function checkPlacement() {
      trigger.scrollIntoView({ block: "center" });
      const rect = trigger.getBoundingClientRect();
      const reply = inlineReply.querySelector('[data-testid="tweetButtonInline"]').getBoundingClientRect();
      check(rect.height === 30 && Math.abs(reply.left - rect.right - 8) < 2, "Launcher gap or height: " + [rect.right, reply.left, rect.height]);
      check(Math.abs(rect.top + rect.height / 2 - reply.top - reply.height / 2) < 2, "Launcher vertical alignment");
      check(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === inline.host, "Launcher hit target");
    }
    checkPlacement();
    trigger.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    trigger.click();
    await wait();
    check(!inlineReply.querySelector('[data-testid="toolBar"]'), "First press activated X instead of AngleTap");
    check(!btn(inline, ".panel").hidden && inline.querySelectorAll(".choice").length === 3, "First click did not open ideas");
    check(requests.length === beforeRequests + 1 && requests.at(-1).post === "Edited Cloudflare post", "First click request");
    check(btn(inline, ".panel").getBoundingClientRect().width > 260, "Panel width");
    btn(inline, ".choice").click();
    await wait();
    check(inlineReply.querySelector('[data-testid="toolBar"]') && editor().innerText.toLowerCase().includes("post-quantum"), "Insert into expanding X editor");
    check(current() === inline && !btn(inline, ".panel").hidden, "Panel lost on expansion");
    check(btn(inline, ".ref-value").textContent === "@Cloudflare", "Reference author");
    btn(inline, ".reference").click();
    check(!btn(inline, ".source").hidden, "Source disclosure");
    btn(inline, ".tools button:last-child").click();
    checkPlacement();
    onPreferenceChange({ iconOnly: { newValue: true } }, "local");
    checkPlacement();
    check(trigger.classList.contains("compact") && trigger.offsetWidth <= 40 && trigger.getAttribute("aria-label"), "Compact launcher");
    trigger.click();
    check(!btn(inline, ".panel").hidden, "Icon-only launcher did not reopen panel");
    check(requests.length === beforeRequests + 1, "Expansion repeated generation");
    // A model-backed X editor owns its paste transaction and commits on a later tick.
    scenario.value = "reply";
    render();
    const controlled = editor();
    controlled.innerHTML = '<div data-block="true"><br></div>';
    let pastes = 0;
    controlled.addEventListener("keydown", (event) => {
      if (event.key === "Backspace") {
        event.preventDefault();
        getSelection().getRangeAt(0).deleteContents();
      }
    });
    controlled.addEventListener("paste", (event) => {
      event.preventDefault();
      pastes++;
      const range = getSelection().getRangeAt(0).cloneRange();
      const text = event.clipboardData.getData("text/plain");
      setTimeout(() => {
        range.deleteContents();
        range.insertNode(document.createTextNode(text));
      }, 0);
    });
    await wait();
    const modelPanel = current();
    btn(modelPanel, ".trigger").click();
    await wait();
    const [first, second] = modelPanel.querySelectorAll(".choice");
    first.click();
    first.click();
    await wait(15);
    check(pastes === 1 && controlled.textContent === first.lastChild.textContent, "Duplicate draft insertion");
    second.click();
    await wait(15);
    check(pastes === 2 && controlled.textContent === first.lastChild.textContent + " " + second.lastChild.textContent, "Draft append");
    btn(modelPanel, ".foot button").click();
    await wait(15);
    check(controlled.textContent === first.lastChild.textContent, "Undo second draft insert");
    // Media belongs to the target post. Synthetic DOM properties avoid network requests.
    scenario.value = "reply";
    render();
    const article = surface.querySelector("article");
    for (const name of ["a", "b", "c", "d", "a"]) {
      const photo = document.createElement("div");
      photo.dataset.testid = "tweetPhoto";
      const img = document.createElement("img");
      Object.defineProperty(img, "currentSrc", {value: "https://pbs.twimg.com/media/" + name + "?name=small"});
      photo.append(img);
      article.append(photo);
    }
    article.append(document.createElement("video"));
    prefs.allPhotos = true;
    await wait();
    const album = current();
    btn(album, ".trigger").click();
    await wait();
    check(requests.at(-1).images.length === 4 && requests.at(-1).images[0].endsWith("name=large"), "Four distinct post photos");
    check(btn(album, ".media-note").textContent.includes("4") && /v[ií]deo/i.test(btn(album, ".media-note").textContent), "Media preview");
    btn(album, ".source input[type=checkbox]").click();
    btn(album, ".primary").click();
    await wait();
    check(requests.at(-1).images.length === 0, "Per-request media opt-out");
    // A new installation asks only on Dictate. Cancel and denial keep the typed direction.
    const normalSend = mock.runtime.sendMessage;
    let opened = 0, recorderStarts = 0;
    mock.runtime.sendMessage = async (msg) => {
      if (msg.op === "prepareMicAccess") return { needsAccess: true };
      if (msg.op === "openMicAccess") { opened++; return { ok: true }; }
      if (msg.op === "mic") { recorderStarts++; return { ok: true }; }
      return normalSend(msg);
    };
    render();
    await wait();
    const voice = current();
    btn(voice, ".trigger").click();
    await wait();
    const field = btn(voice, ".compose");
    const direction = field.querySelector("textarea");
    direction.value = "Minha orientação";
    const dictate = field.querySelector(".icon");
    const cancel = field.querySelector(".mic-cancel");
    check(opened === 0 && recorderStarts === 0, "Panel opening activated the microphone");
    const attachPermission = () => {
      let receive, close, requested = false;
      micPanelListener({
        name: "angletap-mic-access",
        sender: { id: mock.runtime.id, url: mock.runtime.getURL("mic-access.html") + "?tab=42" },
        onMessage: { addListener(fn) { receive = fn; } },
        onDisconnect: { addListener(fn) { close = fn; } },
        postMessage(msg) { requested = msg.request; },
        disconnect() { close?.(); },
      });
      check(requested, "No permission handshake");
      return receive;
    };
    dictate.click();
    let respond = attachPermission();
    cancel.click();
    respond({ granted: true });
    check(opened === 1 && recorderStarts === 0 && cancel.hidden, "Late permission started canceled take");
    dictate.click();
    attachPermission()({ error: "micPermission" });
    check(field.querySelector(".mic-feedback").textContent && direction.value === "Minha orientação", "Permission denial recovery");
    dictate.click();
    attachPermission()({ granted: true });
    await wait(1);
    check(opened === 3 && recorderStarts === 1 && !cancel.hidden, "Permission did not resume the original take");
    cancel.click();
    dictate.click();
    await wait(1);
    check(opened === 3 && recorderStarts === 2, "Repeated permission after grant");
    cancel.click();
    scenario.value = "reply";
    render();
    surface.querySelector('[data-testid="tweetText"]').lang = "es-MX";
    await wait();
    const spanishPost = current();
    spanishPost.querySelector(".trigger").click();
    await wait();
    check(requests.at(-1).language === "es" && requests.at(-1).ui === uiLanguage, "Spanish post detection");
    check(spanishPost.querySelector(".controls select").selectedOptions[0].textContent.includes("Español"), "Spanish language preview");
    await checkPromptJourney();
    result.dataset.qa = "PASS";
    result.textContent = "PASS";
  } catch (e) {
    result.textContent = e.message;
  }
})();
