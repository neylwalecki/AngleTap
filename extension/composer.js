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
    if (editor.matches('[data-testid^="tweetTextarea"]')) {
      // X clips the Draft.js writing area. Put AngleTap beside the native toolbar.
      let group = editor.parentElement;
      while (group && !group.matches('body, main, [role="main"]')) {
        const toolbar = group.querySelector('[data-testid="toolBar"]');
        if (toolbar) {
          if (group.querySelectorAll('[contenteditable="true"][data-testid^="tweetTextarea"]').length === 1) {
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
      id: crypto.randomUUID(),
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
    const mic = button(
      controls,
      "",
      async () => {
        const reply = await send({ op: "mic", editor: state.id });
        if (reply.error) status.textContent = errorText(reply.error);
      },
      "icon",
    );
    mic.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/></svg>';
    mic.append(tr("Ditar", "Dictate"));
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
      if (!open) return;
      lastFocused = editor;
      const prefs = await api.storage.local.get(defaults);
      if (!host.isConnected || panel.hidden) return;
      refreshFlags(prefs);
      if (!loaded) language.value = prefs.language;
      if (!prefs.agreed) {
        status.textContent = errorText("consent");
        return;
      }
      if (!loaded) {
        loaded = true;
        await generate();
      }
    }
    async function generate() {
      if (busy || !editor.isConnected) return;
      if (!sourceInput.value.trim() && !(useImage.checked && !useImage.disabled)) {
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
      generateButton.disabled = true;
      status.textContent = tr("Buscando outros ângulos…", "Finding angles…");
      const result = await send(request);
      scan();
      busy = false;
      generateButton.disabled = false;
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
    state.dictated = (text) => {
      const next = (direction.value.trim() + " " + text).trim();
      if (next.length > 1000) return false;
      direction.value = next;
      direction.focus();
      return true;
    };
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
  api.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg.op === "open") {
      scan(true);
      const visible = AngleContext.editors();
      const target =
        visible.find((el) => el === document.activeElement) ||
        visible.find((el) => el === lastFocused) ||
        (visible.length === 1 && visible[0]);
      if (target) states.get(target)?.open();
    }
    if (msg.op === "dictated") {
      const state = Array.from(states.values()).find(
        (s) => s.id === msg.editor && s.editor.isConnected && s.host.isConnected,
      );
      reply({ ok: state ? state.dictated(msg.text) : false });
    }
  });
  scan();
}
