/* Keep post selection scoped to the editor. Never read messages or the whole feed. */
function createAngleContext(page) {
  const isX = () => page.hostname === "x.com";
  const xEditor =
    '[contenteditable="true"][data-testid^="tweetTextarea"],[data-testid^="tweetTextarea"] [contenteditable="true"]';
  const liEditor =
    '.comments-comment-box [contenteditable="true"],[class*="comment-box"] [contenteditable="true"],[data-test-id*="comment"] [contenteditable="true"]';
  const card = 'article[data-testid="tweet"]';
  const liCard =
    '[data-urn*="urn:li:activity"],.feed-shared-update-v2,.occludable-update,[data-id^="urn:li:activity"]';
  const quoteSelector = '[data-testid="quoteTweet"],[data-testid="quotedTweet"]';
  const postSelector = '[data-testid="tweetText"]';
  let recentAction;
  function allowed() {
    if (isX()) return !/^\/(i\/chat|messages|settings)(\/|$)/.test(page.pathname);
    return (
      page.hostname === "www.linkedin.com" &&
      /^\/(feed|posts|pulse|company|in|groups|events)(\/|$)/.test(page.pathname)
    );
  }
  function read(el) {
    return (el?.innerText || el?.textContent || "").trim();
  }
  function elementText(root, selector) {
    return root ? read(root.querySelector(selector)) : "";
  }
  function visible(el) {
    return el.isConnected && el.getClientRects().length > 0;
  }
  function media(root, x) {
    const imgs = Array.from(
      root?.querySelectorAll(
        x
          ? '[data-testid="tweetPhoto"] img,img[src*="pbs.twimg.com/media/"]'
          : '.update-components-image img,img[src*="media.licdn.com/dms/image/"]',
      ) || [],
    );
    const images = new Set();
    let alt = "";
    for (const img of imgs) {
      if (!visible(img) || img.closest('.update-components-actor,.comments-comment-item,[class*="avatar"]')) continue;
      const owner = img.closest(x ? card + "," + quoteSelector : liCard);
      if (owner && root !== owner && root.contains(owner)) continue;
      let url;
      try { url = new URL(img.currentSrc || img.src, document.baseURI); } catch { continue; }
      if (url.protocol !== "https:" || url.username || url.password || url.port || url.href.length > 2048) continue;
      if (x) {
        if (url.hostname !== "pbs.twimg.com" || !url.pathname.startsWith("/media/")) continue;
        if (url.searchParams.has("name")) url.searchParams.set("name", "large");
      } else if (url.hostname !== "media.licdn.com" || !url.pathname.startsWith("/dms/image/") ||
                 !/feedshare|article-cover|image-shrink/i.test(url.href)) continue;
      if (!images.size) alt = img.alt || "";
      images.add(url.href);
    }
    return { images: [...images], alt, video: Boolean(root?.querySelector("video")) };
  }
  function xSource(root) {
    if (!root) return null;
    const picture = media(root, true);
    const body = root.querySelector(postSelector) || root.querySelector("[lang]");
    const text = read(body);
    const stamp = root.querySelector("time")?.closest("a[href]")?.pathname;
    const account = stamp?.match(/^\/([a-z0-9_]{1,15})\/status\//i)?.[1];
    const author = account ? "@" + account :
      elementText(root, '[data-testid="User-Name"]').match(/(?:^|\s)(@[a-z0-9_]{1,15})\b/i)?.[1];
    return { post: text, author, lang: body?.getAttribute("lang"), ...picture, root, key: stamp || "" };
  }
  function onAction(e) {
    if (!isX() || !(e.target instanceof Element)) return;
    const node = e.target.closest(
      '[data-testid="reply"],[data-testid="retweet"],[data-testid="unretweet"]',
    );
    if (node) {
      recentAction = {
        source: xSource(node.closest(card)),
        mode: node.dataset.testid === "reply" ? "reply" : "menu",
        at: Date.now(),
        editor: null,
      };
    } else if (
      recentAction?.mode === "menu" &&
      e.target.closest('[role="menuitem"],a[href*="/compose/post"]')
    ) {
      const item = e.target.closest('[role="menuitem"],a[href*="/compose/post"]');
      if (
        !item.matches('a[href*="/compose/post"]') &&
        !/(quote|citar|citação|citar post)/i.test(read(item))
      ) {
        recentAction = null;
        return;
      }
      recentAction.mode = "quote";
      recentAction.at = Date.now();
    } else if (
      e.target.closest(
        '[data-testid="SideNav_NewTweet_Button"],[data-testid="FloatingActionButtons_Tweet_Button"]',
      )
    ) {
      recentAction = null;
    }
  }
  document.addEventListener("click", onAction, true);

  function currentArticle() {
    const path = page.pathname.match(/^\/(?:[^/]+\/status|i\/web\/status)\/(\d+)/);
    if (!path) return null;
    return Array.from(document.querySelectorAll(card)).find((a) =>
      Array.from(a.querySelectorAll('a[href*="/status/"]')).some(
        (link) => link.querySelector("time") &&
          link.pathname.match(/\/status\/(\d+)(?:\/history)?\/?$/)?.[1] === path[1],
      ),
    );
  }
  function xTarget(editor) {
    const dialog = editor.closest('[role="dialog"],[aria-modal="true"]');
    const action =
      recentAction?.source &&
      (recentAction.editor === editor || Date.now() - recentAction.at < 45000) &&
      (!recentAction.editor || recentAction.editor === editor)
        ? recentAction
        : null;
    const quote = dialog?.querySelector(quoteSelector);
    const embedded = dialog?.querySelector(card);
    if (dialog && (quote || action?.mode === "quote")) {
      if (action) action.editor = editor;
      return { mode: "quote", source: xSource(quote) || action?.source };
    }
    if (dialog && (embedded || action?.mode === "reply")) {
      if (action) action.editor = editor;
      return { mode: "reply", source: xSource(embedded) || action.source };
    }
    if (!dialog) {
      const root = editor.closest(card) || currentArticle();
      if (root) return { mode: "reply", source: xSource(root) };
    }
    // Some X composers expose the quoted post as a button or a plain link.
    const quotedLink =
      dialog &&
      Array.from(dialog.querySelectorAll('[role="button"],[role="link"],a[href*="/status/"]')).find(
        (el) => el.querySelector(postSelector) || el.querySelector('[data-testid="tweetPhoto"]'),
      );
    if (quotedLink) return { mode: "quote", source: xSource(quotedLink) };
    return null;
  }
  function collect(editor) {
    if (!allowed()) return null;
    let mode,
      source,
      comments = [];
    if (isX()) {
      const target = xTarget(editor);
      if (!target) return null;
      ({ mode, source } = target);
      const main = currentArticle();
      if (main && source?.root === main) {
        const timeline =
          main.closest('[aria-label][role="region"]') ||
          main.closest('[data-testid="primaryColumn"]');
        const candidates = Array.from(timeline?.querySelectorAll(card) || []);
        // Only use articles below the target in its conversation view.
        const start = candidates.indexOf(main);
        if (start >= 0)
          comments = candidates
            .slice(start + 1)
            .filter(
              (el) =>
                visible(el) &&
                el.closest('[data-testid="cellInnerDiv"]') &&
                (el.querySelector('[data-testid="replyingTo"]') ||
                  /(?:Replying to|Em resposta a|En respuesta a|Respondiendo a)\s+@/i.test(read(el))) &&
                !el.querySelector('[data-testid="placementTracking"]'),
            )
            .slice(0, 3)
            .map((el) => elementText(el, postSelector));
      }
    } else {
      const root = editor.closest(liCard);
      if (!root) return { mode: "comment", post: "", comments: "", images: [] };
      mode = "comment";
      const thread = editor.closest(".comments-comment-item,.comments-thread-item");
      const parent = elementText(
        thread,
        ".comments-comment-item__main-content,.comments-comment-item__inline-show-more-text",
      );
      const body = root.querySelector(
        ".update-components-text,.feed-shared-update-v2__description,.feed-shared-text",
      );
      const post = read(body);
      source = {
        lang: body?.getAttribute("lang"),
        key: root.getAttribute("data-urn") || root.getAttribute("data-id") || "",
        post: parent ? post + "\n↳ " + parent : post,
        ...media(root, false),
      };
      comments = Array.from(
        root.querySelectorAll(
          ".comments-comment-item__main-content,.comments-comment-item__inline-show-more-text",
        ),
      )
        .filter(visible)
        .slice(0, 3)
        .map(read);
    }
    const alt = source?.alt;
    const caption = alt && !/^(image|imagem|imagen|photo|foto)$/i.test(alt) ? "\n[" + alt + "]" : "";
    const language = /^pt(?:-|$)/i.test(source?.lang || "")
      ? "pt-BR"
      : /^en(?:-|$)/i.test(source?.lang || "")
        ? "en"
        : /^es(?:-|$)/i.test(source?.lang || "") ? "es" : "";
    return {
      mode,
      language,
      author: source?.author || "",
      key: page.pathname + "|" + (source?.key || ""),
      post: ((source?.post || "") + caption).trim().slice(0, 6000),
      images: source?.images || [],
      video: Boolean(source?.video),
      comments: comments
        .filter(Boolean)
        .map((c) => c.slice(0, 450))
        .join("\n")
        .slice(0, 1500),
    };
  }
  function editors() {
    if (!allowed()) return [];
    return Array.from(document.querySelectorAll(isX() ? xEditor : liEditor)).filter(
      (el) => visible(el) && !el.parentElement?.closest('[contenteditable="true"]'),
    );
  }
  return { allowed, collect, editors, route: () => page.pathname };
}
