function startAngleTap(AngleContext, api) {
  const states = new Map();
  let scheduled = false;
  let launcherId = 0;
  let lastFocused;
  const label = {
    quote: tr("Citar no X", "Quote on X"),
    reply: tr("Responder no X", "Reply on X"),
    comment: tr("Comentar no LinkedIn", "Comment on LinkedIn"),
  };
  let iconOnly = false;
  const initialAppearance = api.storage.local.get({ iconOnly: false });
  const brandUrl = api.runtime.getURL("brand/angletap.png");
  const markUrl = api.runtime.getURL("brand/icon-48.png");
  const styles = `
    :host {--brand:url("${brandUrl}");--mark:url("${markUrl}")}
    :host {
      display:block; clear:both; min-width:0; margin:6px 0; color-scheme:light dark;
      font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; text-align:start;
      --surface:#fffeff; --ink:#30242c; --soft:#655960; --line:#dcd5d6; --hover:#f6f1ee;
      --peach:#ffead4; --rose:#fae3e9; --cream:#fff0e5; --card-ink:#422536;
      --action:#422536; --action-text:#fff; --action-hover:#593449; --focus:#a63908; --pill:#fff6ee; --pill-line:#f4cbb5;
    }
    @media(prefers-color-scheme:dark) {
      :host {--surface:#211e20;--ink:#f7efeb;--soft:#c8bec2;--line:#4c4448;--hover:#352c2f;
        --peach:#483324;--rose:#422c35;--cream:#3a302b;--card-ink:#fff0e4;
        --action:#f2dbe7;--action-text:#34202d;--action-hover:#ffeaf4;--focus:#ffad80;--pill:#fff1e8;--pill-line:#a5755d}
      .bar .brand::after {content:"";position:absolute;inset:0;background:var(--brand) center/contain no-repeat;filter:brightness(0) invert(1);clip-path:inset(0 0 0 26%)}
    }
    *,*::before,*::after{box-sizing:border-box}
    [hidden]{display:none!important}
    button,select,textarea,input{font:inherit;color:inherit}
    button,select{border:1px solid var(--line);border-radius:9px;background:var(--surface);cursor:pointer}
    button{padding:6px 10px} button:disabled{cursor:default}
    button:hover:not(:disabled),select:hover{border-color:var(--soft)}
    :focus-visible{outline:2px solid var(--focus);outline-offset:2px}
    .brand{position:relative;display:block;flex:none;width:112px;height:23px;background:var(--brand) center/contain no-repeat}
    .trigger{display:inline-flex;align-items:center;justify-content:center;min-height:30px;padding:2px 13px;
      border:1px solid var(--pill-line);border-radius:99px;background:var(--pill)}
    .trigger .brand{width:87px;height:19px}
    .trigger.compact{width:30px;padding:2px}
    .trigger.compact .brand{width:24px;height:24px;background-image:var(--mark)}
    :host([data-docked]:not([data-open])){position:absolute;top:anchor(center);left:anchor(left);transform:translateY(-50%);width:max-content;margin:0!important;z-index:1;line-height:0}
    .panel{container-type:inline-size;max-width:680px;min-width:0;padding:clamp(12px,2vw,16px);
      color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:16px;
      box-shadow:0 3px 14px #23121d0b}
    .panel:focus{outline:none}
    .bar,.row,.compose,.tools{display:flex;align-items:center}
    .bar{gap:9px;min-height:28px;margin-bottom:12px}
    .tools{margin-inline-start:auto;gap:1px}
    .tool,.icon,.reference{border:0;background:transparent;color:var(--soft)}
    .tool{display:grid;place-items:center;width:30px;height:30px;padding:5px}
    .tool:hover,.icon:hover,.reference:hover{color:var(--ink);background:var(--hover)}
    svg{display:block;width:17px;height:17px;flex:none}
    .reference{min-width:0;text-align:start;padding:3px 6px 3px 10px;border-inline-start:1px solid var(--line);
      border-radius:0;font-size:13px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
    .ref-value{color:var(--ink)} .ref-value.author{color:light-dark(#0774a5,#7dd4f9)}
    .reference[aria-expanded=true]{text-decoration:underline;text-underline-offset:3px}
    .source{margin:0 0 12px;padding:9px;background:var(--hover);border-radius:9px}
    textarea{display:block;min-width:0;width:100%;resize:vertical;padding:8px;background:var(--surface);border:1px solid var(--line);border-radius:8px}
    .row{gap:7px;flex-wrap:wrap}
    .source label{display:inline-flex;align-items:center;gap:4px;font-size:12px;margin-top:6px}
    .source select{margin-bottom:6px}
    input[type=checkbox]{accent-color:var(--focus)}
    .options{display:grid;gap:4px;margin:0 0 12px}
    .options:empty,.status:empty,.foot:not(:has(button:not([hidden]))){display:none}
    .choice{display:block;width:100%;text-align:start;white-space:pre-wrap;overflow-wrap:anywhere;
      padding:9px 14px 10px;border:1px solid transparent;border-radius:11px;background:var(--peach);color:var(--card-ink);line-height:1.4;font-size:15px}
    .choice:nth-child(3n+2){background:var(--rose)} .choice:nth-child(3n){background:var(--cream)}
    .choice b{display:block;font-size:12px;font-weight:700;margin-bottom:3px}
    .choice:hover:not(:disabled){border-color:color-mix(in srgb,var(--card-ink) 35%,transparent)}
    .compose{align-items:center;border:1px solid var(--line);border-radius:10px;overflow:hidden}
    .compose:focus-within{outline:2px solid var(--focus);outline-offset:1px}
    .compose textarea{border:0;border-radius:0;padding:9px 11px;resize:none;line-height:1.4;max-height:8em;field-sizing:content}
    .compose textarea:focus-visible{outline:0}
    .icon{display:inline-flex;align-items:center;gap:5px;flex:none;max-width:49%;padding:6px 9px;min-height:32px;font-size:13px}
    .mic-active{color:var(--focus);font-weight:650}
    .controls{margin-top:8px}
    select{padding:6px;max-width:100%;min-height:34px;color:var(--soft);font-size:13px}
    .select-wrap{display:inline-grid;align-items:center;position:relative;max-width:100%;color:var(--soft)}
    .select-wrap select{appearance:none;padding-inline:10px 30px}
    .select-wrap::after{content:"";position:absolute;inset-inline-end:12px;width:7px;height:7px;
      border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-2px) rotate(45deg);pointer-events:none}
    .primary{margin-inline-start:auto;background:var(--action);color:var(--action-text);border:1px solid transparent;
      font-weight:700;min-height:35px;padding:6px 15px}
    .primary:hover:not(:disabled){background:var(--action-hover)}
    .status,.foot,.confirm{font-size:13px;margin:7px 0;color:var(--soft);overflow-wrap:anywhere}
    .progress{display:flex;align-items:center;gap:8px;font-weight:600;color:var(--focus);margin:10px 0}
    .progress::before,.primary:disabled[data-loading]::before{content:"";display:inline-block;width:1em;height:1em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:spin .8s linear infinite}
    .primary[data-loading]::before{vertical-align:-.12em;margin-right:6px}
    @keyframes spin{to{transform:rotate(1turn)}}
    @media(prefers-reduced-motion:reduce){.progress::before,.primary::before{animation:none!important}}
    @container(max-width:380px){.bar{gap:4px}.bar .brand{width:83px}.ref-label{display:none}.choice{padding:9px 11px}.controls{gap:5px}.primary{padding:6px 10px}}
    @container(max-width:305px){.primary{width:100%}}
    @container(max-width:275px){.reference{padding-inline:4px}.bar .brand{width:66px}}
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
    const wrap = parent.classList.contains("controls") ? make("span", "", parent, "select-wrap") : parent;
    const el = make("select", "", wrap);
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
    const blocks = editor.querySelectorAll('[data-block="true"]');
    if (blocks.length) return Array.from(blocks, (block) => block.textContent).join("\n");
    if (!editor.textContent && editor.innerHTML.toLowerCase() === "<br>") return "";
    return editor.innerText ?? editor.textContent ?? "";
  }
  async function replaceText(editor, value) {
    if (raw(editor) === value) return true;
    editor.focus();
    const range = document.createRange();
    range.selectNodeContents(editor);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    const draft = editor.matches('[data-testid^="tweetTextarea"]') &&
      editor.querySelector('[data-block="true"],[data-offset-key]');
    if (draft) {
      // Draft.js owns the text model. Let it observe the selection and handle
      // one plain-text paste rather than also inserting into its DOM.
      if (!editor.isConnected || document.activeElement !== editor) return false;
      document.dispatchEvent(new Event("selectionchange"));
      if (value) {
        const clipboard = new DataTransfer();
        clipboard.setData("text/plain", value);
        editor.dispatchEvent(new ClipboardEvent("paste", {
          clipboardData: clipboard, bubbles: true, cancelable: true, composed: true,
        }));
      } else {
        document.execCommand("delete");
      }
      await new Promise((resolve) => setTimeout(resolve, 0));
    } else if (value) {
      document.execCommand("insertText", false, value);
    } else {
      document.execCommand("delete");
    }
    if (draft) return raw(editor) === value;
    return raw(editor).replace(/\n+$/, "") === value.replace(/\n+$/, "");
  }
  function positionHost(host, editor, slot) {
    // The compact X reply row expands on press. Keep the trigger and panel
    // outside that row so X cannot move the target between pointerdown and click.
    const inlineReply = editor.closest('[data-testid="inline_reply_offscreen"]');
    if (inlineReply && inlineReply.querySelectorAll('[contenteditable="true"]').length === 1) {
      if (inlineReply.nextElementSibling !== host) inlineReply.after(host);
      let action = CSS.supports("position-anchor: --reply") &&
        inlineReply.querySelector('[data-testid="tweetButtonInline"]');
      while (action && action !== inlineReply) {
        const row = action.parentElement;
        const style = getComputedStyle(row);
        if (style.display.includes("flex") && style.flexDirection === "row" && row.children.length > 1) {
          if (action.previousElementSibling !== slot) action.before(slot);
          break;
        }
        action = row;
      }
      if (!action || action === inlineReply) slot.remove();
      host.toggleAttribute("data-docked", slot.isConnected);
      const inset = editor.getBoundingClientRect().left - inlineReply.getBoundingClientRect().left;
      host.style.marginLeft = Math.max(0, inset) + "px";
      host.style.marginRight = "16px";
      return;
    }
    slot.remove();
    host.removeAttribute("data-docked");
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
    const slot = document.createElement("span");
    slot.setAttribute("aria-hidden", "true");
    slot.style.cssText = "align-self:center;flex:none;height:30px;margin-inline-end:8px;pointer-events:none";
    slot.style.anchorName = "--angletap-" + ++launcherId;
    host.style.positionAnchor = slot.style.anchorName;
    positionHost(host, editor, slot);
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
    const trigger = button(shadow, "", () => toggle(true), "trigger");
    trigger.title = tr("Abrir AngleTap", "Open AngleTap");
    trigger.setAttribute("aria-label", trigger.title);
    trigger.setAttribute("aria-expanded", "false");
    make("span", "", trigger, "brand").setAttribute("aria-hidden", "true");
    state.setIconOnly = (value) => {
      trigger.classList.toggle("compact", value);
      slot.style.width = value ? "30px" : "115px";
    };
    state.setIconOnly(iconOnly);
    const panel = make("section", "", shadow, "panel");
    panel.hidden = true;
    panel.tabIndex = -1;
    panel.setAttribute("aria-label", "AngleTap · " + label[source.mode]);
    const header = make("div", "", panel, "bar");
    make("span", "", header, "brand").setAttribute("aria-hidden", "true");
    const summary = button(header, "", () => setSourceOpen(details.hidden), "reference");
    summary.setAttribute("aria-expanded", "false");
    make("span", tr("Referência · ", "Source · "), summary, "ref-label");
    const refValue = make("span", "", summary, "ref-value");
    const tools = make("div", "", header, "tools");
    function tool(name, path, action) {
      const el = button(tools, "", action, "tool");
      el.setAttribute("aria-label", name);
      el.title = name;
      el.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        path +
        "</svg>";
    }
    tool(
      tr("Preferências", "Settings"),
      '<path d="m9.5 3 .7-1h3.6l.7 2.3 2 .9 2.2-.5 1.8 3-1.6 1.8.2 2.3 1.5 1.8-1.8 3.2-2.3-.4-2 .9-.8 2.4h-3.5l-.8-2.4-2-.9-2.3.4-1.8-3.2 1.6-1.8.1-2.3-1.5-1.8 1.8-3 2.2.5 1.9-.9z"/><circle cx="12" cy="11" r="3"/>',
      () => send({ op: "settings" }),
    );
    tool(tr("Fechar", "Close"), '<path d="m6 6 12 12M18 6 6 18"/>', () => toggle(false));
    const details = make("div", "", panel, "source");
    details.id = "reference";
    summary.setAttribute("aria-controls", details.id);
    details.hidden = true;
    function setSourceOpen(open) {
      details.hidden = !open;
      summary.setAttribute("aria-expanded", String(open));
    }
    if (source.manual) {
      const mode = select(
        details,
        tr("Ação", "Action"),
        [
          ["quote", label.quote],
          ["reply", label.reply],
        ],
        source.mode,
      );
      mode.addEventListener("change", () => {
        state.source.mode = mode.value;
        panel.setAttribute("aria-label", "AngleTap · " + label[mode.value]);
      });
    }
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
    opts.setAttribute("role", "group");
    opts.setAttribute("aria-live", "polite");
    opts.setAttribute(
      "aria-label",
      tr("Sugestões para inserir no rascunho", "Ideas to insert into your draft"),
    );
    const status = make("div", "", panel, "status");
    status.setAttribute("role", "status");
    const compose = make("div", "", panel, "compose");
    const direction = input(
      compose,
      tr("Quer seguir por outro caminho?", "Want to take a different angle?"),
      1000,
      1,
    );
    const mic = button(compose, "", dictate, "icon");
    mic.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/></svg>';
    const micLabel = make("span", tr("Ditar", "Dictate"), mic);
    const cancelMic = button(panel, tr("Cancelar ditado", "Cancel dictation"), () =>
      endDictation(),
    );
    cancelMic.hidden = true;
    const micInfo = make("div", "", panel, "status");
    micInfo.setAttribute("role", "status");
    const recovered = input(panel, tr("Transcrição para copiar", "Transcript to copy"), 1000, 2);
    recovered.readOnly = true;
    recovered.hidden = true;
    let session;
    const controls = make("div", "", panel, "row controls");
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
        ["auto", tr("Até 3", "Up to 3")],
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
    const confirm = make("div", "", panel, "row confirm");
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
    state.dispose = () => {
      slot.remove();
      endDictation();
    };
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
      const original = sourceInput.value.trim() === state.source.post;
      const author = original && state.source.author;
      refValue.textContent =
        author ||
        sourceInput.value.trim().slice(0, 86) ||
        (state.source.image ? tr("Imagem", "Image") : tr("Informar post", "Enter post"));
      refValue.classList.toggle("author", Boolean(author));
      summary.title = label[state.source.mode] + " · " + refValue.textContent;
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
      host.toggleAttribute("data-open", open);
      slot.hidden = open;
      panel.hidden = !open;
      trigger.hidden = open;
      trigger.setAttribute("aria-expanded", String(open));
      if (!open) {
        endDictation();
        trigger.focus({ preventScroll: true });
        return;
      }
      panel.focus({ preventScroll: true });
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
        setSourceOpen(true);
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
        choice.title = tr("Inserir no rascunho", "Insert into draft");
        make("b", option.label, choice);
        choice.append(option.text);
      }
      status.textContent = "";
    }
    let inserting = false;
    function use(value, restoring) {
      if (inserting || value == null || !editor.isConnected) return;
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
    async function apply(value, restoring) {
      if (inserting) return;
      confirm.hidden = true;
      pending = null;
      const before = raw(editor);
      if (!restoring && (state.saved === null || before !== state.inserted)) state.saved = before;
      inserting = true;
      let applied;
      try {
        applied = !editor.querySelector('[contenteditable="false"],img,a[href]') &&
          await replaceText(editor, value);
      } catch {
        applied = false;
      } finally {
        inserting = false;
      }
      if (!editor.isConnected || !host.isConnected) return;
      if (!applied) {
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
      }
    });
    updatePreview();
    state.update = (next) => {
      positionHost(host, editor, slot);
      const authorChanged = state.source.author !== next.author;
      state.source = next;
      panel.setAttribute("aria-label", "AngleTap · " + label[next.mode]);
      if (!sourceInput.value || authorChanged) {
        if (!sourceInput.value) sourceInput.value = next.post;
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
  function setAppearance(value) {
    iconOnly = value === true;
    for (const state of states.values()) state.setIconOnly(iconOnly);
  }
  let appearanceChanged = false;
  api.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.iconOnly) {
      appearanceChanged = true;
      setAppearance(changes.iconOnly.newValue);
    }
  });
  initialAppearance.then((prefs) => {
    if (!appearanceChanged) setAppearance(prefs.iconOnly);
  });
  scan();
}
