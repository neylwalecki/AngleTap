function startAngleTap(AngleContext, api) {
  const states = new Map();
  let scheduled = false;
  let lastFocused;
  const label = {
    quote: tr("Citar no X", "Quote on X"),
    reply: tr("Responder no X", "Reply on X"),
    comment: tr("Comentar no LinkedIn", "Comment on LinkedIn"),
  };
  const styles = `
    :host{display:block;clear:both;margin:6px 0;color-scheme:light dark;font:14px/1.45 system-ui,sans-serif;color:CanvasText;text-align:start}
    *{box-sizing:border-box} [hidden]{display:none!important} button,select,textarea,input{font:inherit;color:inherit}
    button,select{cursor:pointer;border:1px solid color-mix(in srgb,CanvasText 23%,transparent);background:Canvas;border-radius:7px;padding:6px 10px}
    button:hover{border-color:#568778} :focus-visible{outline:2px solid #39a48c;outline-offset:2px}
    .trigger{font-weight:650;font-size:13px;letter-spacing:.01em;border-radius:2em;padding:5px 12px}
    .panel{background:Canvas;border:1px solid color-mix(in srgb,CanvasText 22%,transparent);border-radius:12px;padding:14px;max-width:600px;box-shadow:0 4px 16px #0001;margin-top:6px}
    .bar,.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap} .bar{justify-content:space-between}
    .small,summary{font-size:12px} summary{cursor:pointer;overflow-wrap:anywhere;margin:7px 0}
    textarea{display:block;width:100%;resize:vertical;padding:8px;border-radius:7px;border:1px solid color-mix(in srgb,CanvasText 25%,transparent);background:Canvas}
    .options{display:grid;gap:6px;margin:8px 0}.choice{text-align:start;white-space:pre-wrap;padding:8px 10px}.choice b{display:block;font-size:12px;color:light-dark(#246656,#89cebc);margin-bottom:2px}
    .primary{background:light-dark(#165648,#a2dfcc);color:light-dark(white,#113c32);font-weight:650}
    .row{margin:7px 0}.status{font-size:13px;margin:5px 0;overflow-wrap:anywhere}.subtle{font-size:12px}
    .foot{margin-top:10px}.icon{display:inline-flex;align-items:center;gap:5px} svg{width:15px;height:15px}
    .progress{display:flex;align-items:center;gap:8px;font-weight:600;color:light-dark(#165648,#a2dfcc);margin:8px 0}
    .progress::before,.primary:disabled[data-loading]::before{content:"";display:inline-block;width:1em;height:1em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:spin .8s linear infinite}
    .primary[data-loading]::before{vertical-align:-.12em;margin-right:6px}
    @keyframes spin{to{transform:rotate(1turn)}} @media(prefers-reduced-motion:reduce){.progress::before,.primary::before{animation:none!important}}
    button:disabled{cursor:default}.mic-active{font-weight:650}
    input[type=checkbox]{width:auto}.row label{display:inline-flex;align-items:center;gap:4px}
  `;
  function make(tag, text, parent, cls) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    parent.append(el);
    return el;
  }
  function button(parent, text, fn, cls) {
    const el = make("button", text, parent, cls);
    el.type = "button";
    el.addEventListener("click", fn);
    return el;
  }
  function select(parent, name, items, initial) {
    const el = make("select", "", parent);
    el.setAttribute("aria-label", name);
    for (const [value, text] of items) {
      const opt = make("option", text, el);
      opt.value = value;
    }
    el.value = initial;
    return el;
  }
  function input(parent, hint, max, rows) {
    const el = make("textarea", "", parent);
    el.rows = rows;
    el.maxLength = max;
    el.placeholder = hint;
    el.setAttribute("aria-label", hint);
    return el;
  }
  function raw(editor) {
    if (!editor.textContent && editor.innerHTML.toLowerCase() === "<br>") return "";
    return editor.innerText ?? editor.textContent ?? "";
  }
  function replaceText(editor, value) {
    editor.focus();
    const range = document.createRange();
    range.selectNodeContents(editor);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    // Use the editing transaction so React/Draft.js/Quill receive native input and undo.
    if (value) document.execCommand("insertText", false, value);
    else if (raw(editor)) document.execCommand("delete");
    return raw(editor).replace(/\n+$/, "") === value.replace(/\n+$/, "");
  }
  function positionHost(host, editor) {
    // The compact X reply row expands on press. Keep the trigger and panel
    // outside that row so X cannot move the target between pointerdown and click.
    const inlineReply = editor.closest('[data-testid="inline_reply_offscreen"]');
    if (inlineReply && inlineReply.querySelectorAll('[contenteditable="true"]').length === 1) {
      if (inlineReply.nextElementSibling !== host) inlineReply.after(host);
      const inset = editor.getBoundingClientRect().left - inlineReply.getBoundingClientRect().left;
      host.style.marginLeft = Math.max(0, inset) + "px";
      host.style.marginRight = "16px";
      return;
    }
    host.style.removeProperty("margin-left");
    host.style.removeProperty("margin-right");
    if (editor.matches('[data-testid^="tweetTextarea"]')) {
      // X clips the Draft.js writing area. Put AngleTap beside the native toolbar.
      let group = editor.parentElement;
      while (group && !group.matches('body, main, [role="main"]')) {
        const toolbar = group.querySelector('[data-testid="toolBar"]');
        if (toolbar) {
          if (
            group.querySelectorAll('[contenteditable="true"][data-testid^="tweetTextarea"]')
              .length === 1
          ) {
            if (toolbar.previousElementSibling !== host) toolbar.before(host);
            return;
          }
          break;
        }
        if (group.matches('article, [role="dialog"], [data-testid="cellInnerDiv"]')) break;
        group = group.parentElement;
      }
    }
    const anchor = editor.closest('[data-testid$="_label"],.ql-container') || editor;
    if (anchor.nextElementSibling !== host) anchor.after(host);
  }
  function mount(editor, source) {
    const host = document.createElement("div");
    positionHost(host, editor);
    const shadow = host.attachShadow({ mode: "closed" });
    make("style", styles, shadow);
    const state = {
      route: AngleContext.route(),
      editor,
      host,
      source,
      previous: [],
      version: 0,
      saved: null,
      inserted: null,
    };
    states.set(editor, state);
    const trigger = button(shadow, "AngleTap", () => toggle(true), "trigger");
    trigger.setAttribute("aria-expanded", "false");
    const panel = make("section", "", shadow, "panel");
    panel.hidden = true;
    panel.setAttribute("aria-label", "AngleTap");
    const header = make("div", "", panel, "bar");
    const title = make("strong", label[source.mode], header);
    if (source.manual) {
      const mode = select(
        header,
        tr("Ação", "Action"),
        [
          ["quote", label.quote],
          ["reply", label.reply],
        ],
        source.mode,
      );
      mode.addEventListener("change", () => {
        state.source.mode = mode.value;
        title.textContent = label[mode.value];
      });
    }
    button(
      header,
      tr("Fechar", "Close"),
      () => {
        toggle(false);
        editor.focus();
      },
      "small",
    );
    const details = make("details", "", panel);
    const summary = make("summary", "", details);
    const sourceInput = input(
      details,
      tr("Texto do post de referência", "Source post text"),
      6000,
      3,
    );
    sourceInput.value = source.post;
    const contextFlags = make("div", "", details, "row small");
    function flag(text) {
      const wrap = make("label", "", contextFlags);
      const box = make("input", "", wrap);
      box.type = "checkbox";
      wrap.append(text);
      return box;
    }
    const useImage = flag(tr("Incluir imagem", "Include image"));
    const useComments = flag(tr("Incluir comentários", "Include visible replies"));
    const progress = make("div", "", panel, "progress");
    progress.setAttribute("role", "status");
    progress.hidden = true;
    const opts = make("div", "", panel, "options");
    const status = make("div", "", panel, "status");
    status.setAttribute("role", "status");
    const direction = input(
      panel,
      tr("Quer seguir por outro caminho?", "Want to take a different angle?"),
      1000,
      2,
    );
    const controls = make("div", "", panel, "row");
    const mic = button(controls, "", dictate, "icon");
    mic.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/></svg>';
    const micLabel = make("span", tr("Ditar", "Dictate"), mic);
    const cancelMic = button(controls, tr("Cancelar ditado", "Cancel dictation"), () =>
      endDictation(),
    );
    cancelMic.hidden = true;
    const micInfo = make("div", "", panel, "status");
    micInfo.setAttribute("role", "status");
    const recovered = input(panel, tr("Transcrição para copiar", "Transcript to copy"), 1000, 2);
    recovered.readOnly = true;
    recovered.hidden = true;
    let session;
    const language = select(
      controls,
      tr("Idioma da sugestão", "Suggestion language"),
      [
        ["auto", tr("Idioma do post", "Post language")],
        ["pt-BR", "Português"],
        ["en", "English"],
      ],
      "auto",
    );
    const count = select(
      controls,
      tr("Quantidade de sugestões", "Number of suggestions"),
      [
        ["auto", tr("Automático · até 3", "Auto · up to 3")],
        ...[1, 2, 3].map((n) => [
          String(n),
          String(n) + (n === 1 ? tr(" ideia", " idea") : tr(" ideias", " ideas")),
        ]),
      ],
      "auto",
    );
    const generateButton = button(controls, tr("Gerar ideias", "Get ideas"), generate, "primary");
    const foot = make("div", "", panel, "row foot");
    const undo = button(
      foot,
      tr("Restaurar rascunho", "Restore draft"),
      () => use(state.saved, true),
      "subtle",
    );
    undo.hidden = true;
    button(foot, tr("Preferências", "Settings"), () => send({ op: "settings" }), "subtle");
    const confirm = make("div", "", panel, "row");
    const pendingText = make("span", "", confirm, "small");
    let pending;
    button(confirm, tr("Substituir", "Replace"), () => {
      if (pending) apply(pending.value, pending.restoring);
    });
    button(confirm, tr("Manter meu texto", "Keep my text"), () => {
      confirm.hidden = true;
      pending = null;
    });
    confirm.hidden = true;
    let loaded = false,
      busy = false,
      untouched = raw(editor);
    async function send(message) {
      try {
        return (await api.runtime.sendMessage(message)) || { error: "host" };
      } catch {
        return { error: "host" };
      }
    }
    function endDictation(message = "") {
      const previous = session;
      session = null;
      previous?.port?.disconnect();
      mic.disabled = false;
      mic.classList.remove("mic-active");
      micLabel.textContent = tr("Ditar", "Dictate");
      micInfo.textContent = message;
      cancelMic.hidden = true;
      generateButton.disabled = busy;
    }
    async function dictate() {
      if (session?.port) {
        mic.disabled = true;
        session.port.postMessage({ op: "finish" });
        return;
      }
      if (session || !loaded) return;
      const current = {};
      recovered.hidden = true;
      session = current;
      mic.disabled = true;
      generateButton.disabled = true;
      micInfo.textContent = tr("Abrindo microfone…", "Starting microphone…");
      cancelMic.hidden = false;
      const ready = await send({ op: "mic" });
      if (session !== current) return;
      if (!ready.ok) {
        endDictation(errorText(ready.error));
        return;
      }
      try {
        const port = api.runtime.connect({ name: "angletap-dictation" });
        current.port = port;
        port.onDisconnect.addListener(() => {
          if (session === current) endDictation(errorText("micDevice"));
        });
        port.onMessage.addListener((reply) => {
          if (session !== current) return;
          if (reply.text) {
            const next = [direction.value.trim(), reply.text].filter(Boolean).join(" ");
            endDictation();
            if (next.length <= direction.maxLength) {
              direction.value = next;
              direction.focus();
            } else {
              recovered.hidden = false;
              recovered.value = reply.text;
              recovered.focus();
              recovered.select();
              micInfo.textContent = tr(
                "A orientação ficou longa. Copie o trecho que deseja usar.",
                "Direction too long. Copy the part you want to use.",
              );
            }
          } else if (reply.phase === "recording") {
            mic.classList.add("mic-active");
            mic.disabled = false;
            micLabel.textContent = tr("Concluir e transcrever", "Finish and transcribe");
            micInfo.textContent = tr("Gravando…", "Recording…");
          } else if (reply.phase === "transcribing") {
            mic.disabled = true;
            micLabel.textContent = tr("Transcrevendo…", "Transcribing…");
            micInfo.textContent = micLabel.textContent;
            cancelMic.hidden = true;
          } else if (reply.phase === "ready") {
            mic.disabled = false;
            cancelMic.hidden = false;
            micLabel.textContent = tr("Enviar para transcrever", "Send for transcription");
            micInfo.textContent = reply.error
              ? errorText(reply.error)
              : tr("Gravação pronta.", "Recording ready.");
          } else {
            endDictation(errorText(reply.error));
          }
        });
      } catch {
        endDictation(errorText("micDevice"));
      }
    }
    state.dispose = () => endDictation();
    function showLoading(active) {
      progress.hidden = !active;
      progress.textContent = active ? tr("Gerando ideias…", "Generating ideas…") : "";
      opts.setAttribute("aria-busy", String(active));
      generateButton.toggleAttribute("data-loading", active);
      generateButton.disabled = active || Boolean(session);
      generateButton.textContent = active ? progress.textContent : tr("Gerar ideias", "Get ideas");
    }
    function updatePreview() {
      const known = state.source.language;
      const auto = language.options[0];
      auto.textContent =
        known && sourceInput.value === state.source.post
          ? tr("Auto · ", "Auto · ") + (known === "en" ? "English" : "Português")
          : tr("Idioma do post", "Post language");
      summary.textContent =
        tr("Referência", "Source") +
        " · " +
        (sourceInput.value.trim().slice(0, 86) ||
          (state.source.image ? tr("Imagem", "Image") : tr("Informar post", "Enter post")));
    }
    sourceInput.addEventListener("input", updatePreview);
    function refreshFlags(prefs) {
      useImage.disabled = !prefs.image || !state.source.image;
      useComments.disabled = !prefs.comments || !state.source.comments;
      if (!loaded) {
        useImage.checked = !useImage.disabled;
        useComments.checked = !useComments.disabled;
      }
    }
    async function toggle(open) {
      panel.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
      if (!open) {
        endDictation();
        return;
      }
      if (!loaded) showLoading(true);
      lastFocused = editor;
      const prefs = await api.storage.local.get(defaults);
      if (!host.isConnected || panel.hidden) return;
      refreshFlags(prefs);
      if (!loaded) language.value = prefs.language;
      if (!prefs.agreed) {
        showLoading(false);
        status.textContent = errorText("consent");
        return;
      }
      if (!loaded) {
        loaded = true;
        await generate();
      }
    }
    async function generate() {
      if (busy || session || !editor.isConnected) return;
      if (!sourceInput.value.trim() && !(useImage.checked && !useImage.disabled)) {
        showLoading(false);
        details.open = true;
        sourceInput.focus();
        status.textContent = errorText("context");
        return;
      }
      const snapshot = raw(editor);
      const version = ++state.version;
      const prev = state.previous.map((p) => p.text).join("\n");
      const request = {
        op: "generate",
        mode: state.source.mode,
        post: sourceInput.value,
        ui: pt ? "pt-BR" : "en",
        image: useImage.checked && !useImage.disabled ? state.source.image : "",
        comments: useComments.checked && !useComments.disabled ? state.source.comments : "",
        language:
          language.value === "auto" && sourceInput.value === state.source.post
            ? state.source.language || "auto"
            : language.value,
        count: count.value === "auto" ? "auto" : Number(count.value),
        draft: snapshot,
        direction: direction.value,
        previous: prev,
      };
      busy = true;
      showLoading(true);
      status.textContent = "";
      const result = await send(request);
      scan();
      busy = false;
      showLoading(false);
      if (state.version !== version || !host.isConnected || !editor.isConnected) return;
      if (result.error || !Array.isArray(result.options)) {
        status.textContent = errorText(result.error);
        return;
      }
      untouched = snapshot;
      state.previous = result.options;
      opts.replaceChildren();
      confirm.hidden = true;
      pending = null;
      for (const option of result.options) {
        const choice = button(opts, "", () => use(option.text, false), "choice");
        make("b", option.label, choice);
        choice.append(option.text);
      }
      status.textContent = tr(
        "Escolha uma ideia para inserir no rascunho.",
        "Choose an idea to insert into your draft.",
      );
    }
    function use(value, restoring) {
      if (value == null || !editor.isConnected) return;
      const now = raw(editor);
      const expected = state.inserted ?? untouched;
      if (now !== expected) {
        pending = { value, restoring };
        pendingText.textContent = tr(
          "O rascunho mudou. Substituir o texto atual?",
          "Your draft changed. Replace its current text?",
        );
        confirm.hidden = false;
        return;
      }
      apply(value, restoring);
    }
    function apply(value, restoring) {
      confirm.hidden = true;
      pending = null;
      const before = raw(editor);
      if (!restoring && (state.saved === null || before !== state.inserted)) state.saved = before;
      if (
        editor.querySelector('[contenteditable="false"],img,a[href]') ||
        !replaceText(editor, value)
      ) {
        status.textContent = tr(
          "Este editor requer inserção manual. Selecione e copie o texto abaixo.",
          "This editor needs manual insertion. Select and copy the text below.",
        );
        const fallback = input(opts, tr("Texto para copiar", "Text to copy"), 8000, 3);
        fallback.value = value;
        fallback.readOnly = true;
        fallback.focus();
        fallback.select();
        return;
      }
      state.inserted = restoring ? null : raw(editor);
      if (restoring) {
        state.saved = null;
        untouched = raw(editor);
      }
      undo.hidden = restoring;
      status.textContent = restoring
        ? tr("Rascunho restaurado.", "Draft restored.")
        : tr(
            "Ideia inserida. Você pode editar no campo da rede.",
            "Idea inserted. Edit it in the original field.",
          );
    }
    state.open = () => toggle(true);
    editor.addEventListener("focus", () => {
      lastFocused = editor;
    });
    shadow.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        toggle(false);
        editor.focus();
      }
    });
    updatePreview();
    state.update = (next) => {
      positionHost(host, editor);
      state.source = next;
      title.textContent = label[next.mode];
      if (!sourceInput.value) {
        sourceInput.value = next.post;
        updatePreview();
      }
    };
    return state;
  }
  function scan(force = false) {
    scheduled = false;
    for (const [editor, s] of states)
      if (
        !s.host.isConnected ||
        !editor.isConnected ||
        !AngleContext.allowed() ||
        s.route !== AngleContext.route()
      ) {
        s.version++;
        s.dispose();
        s.host.remove();
        states.delete(editor);
      }
    for (const editor of AngleContext.editors()) {
      let context = AngleContext.collect(editor);
      const s = states.get(editor);
      if (!context && force && AngleContext.allowed()) {
        context = { mode: "quote", manual: true, post: "", image: "", comments: "" };
      }
      if (!context) {
        if (s && !s.source.manual) {
          s.version++;
          s.dispose();
          s.host.remove();
          states.delete(editor);
        }
        continue;
      }
      if (
        s &&
        (s.source.key !== context.key ||
          s.source.mode !== context.mode ||
          (s.source.post && context.post && s.source.post !== context.post))
      ) {
        s.version++;
        s.dispose();
        s.host.remove();
        states.delete(editor);
      }
      if (!states.has(editor)) mount(editor, context);
      else states.get(editor).update(context);
    }
  }
  new MutationObserver((records) => {
    if (scheduled || !records.some((r) => r.addedNodes.length || r.removedNodes.length)) return;
    scheduled = true;
    setTimeout(scan, 120);
  }).observe(document.documentElement, { childList: true, subtree: true });
  api.runtime.onMessage.addListener((msg) => {
    if (msg.op === "open") {
      scan(true);
      const visible = AngleContext.editors();
      const target =
        visible.find((el) => el === document.activeElement) ||
        visible.find((el) => el === lastFocused) ||
        (visible.length === 1 && visible[0]);
      if (target) states.get(target)?.open();
    }
  });
  scan();
}
