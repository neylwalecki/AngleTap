// Isolated browser fixture: the real composer and DOM adapters, an in-memory AI transport.
const scenario = document.querySelector("#scenario");
const surface = document.querySelector("#surface");
const site = { hostname: "x.com", pathname: "/example/status/123" };
const listeners = [];
const requests = [];
const prefs = { ...defaults, agreed: true, comments: true, image: true };
let onPreferenceChange, micPanelListener;
const mock = {
  storage: { local: { get: async () => prefs }, onChanged: { addListener(fn) { onPreferenceChange = fn; } } },
  runtime: {
    id: "angletap-test",
    getURL: (name) => new URL("../extension/" + name, document.baseURI).href,
    onConnect: { addListener(fn) { micPanelListener = fn; } },
    onMessage: {
      addListener(fn) {
        listeners.push(fn);
      },
    },
    async sendMessage(msg) {
      if (msg.op !== "generate") return { error: "host" };
      requests.push(msg);
      await new Promise((r) => setTimeout(r, 40));
      const br = msg.language === "pt-BR" || (msg.language === "auto" && msg.mode === "comment");
      let examples = br
        ? [
            ["Detalhe", "O melhor detalhe é que dava para testar a ideia antes de investir nela."],
            ["Pergunta", "Em que momento vocês perceberam que o rascunho já bastava para testar?"],
            [
              "Consequência",
              "Um protótipo de papel ainda tem um belo atalho: dá para mudar de ideia com uma borracha.",
            ],
          ]
        : [
            [tr("O prazo", "Timing"), "“Post-quantum” sounds futuristic until you get to “as soon as possible.”"],
            [tr("Quem assinou", "Signatories"), "That’s quite a group to get on the same page."],
            [tr("Curiosidade", "Question"), "Which part of the migration is proving hardest to get started?"],
          ];
      if (msg.direction)
        examples = br
          ? [
              ["Curiosidade", "Qual foi a primeira coisa que alguém tentou fazer no papel?"],
              ["Observação", "Às vezes o primeiro teste só precisa de uma mesa e uma caneta."],
              ["Detalhe", "Fiquei curioso para ver o que vocês apagaram do primeiro desenho."],
            ]
          : [
              [tr("Quem assinou", "Signatories"), "Imagine finding a meeting time that worked for that list."],
              [tr("Curiosidade", "Question"), "Who made the first call to get that group together?"],
              [tr("Observação", "Observation"), "Getting those names on one page feels like a milestone on its own."],
            ];
      const n = msg.count === "auto" ? (/duas|two/.test(msg.direction) ? 2 : 3) : msg.count;
      return { options: examples.slice(0, n).map(([label, text]) => ({ label, text })) };
    },
  },
};
function render() {
  const mode = scenario.value;
  site.hostname = mode === "comment" ? "www.linkedin.com" : "x.com";
  site.pathname = mode === "comment" ? "/feed/update/urn:li:activity:123" : "/example/status/123";
  const xPost =
    '<article data-testid="tweet"><b data-testid="User-Name">Cloudflare @Cloudflare</b><p lang="en" data-testid="tweetText">Joint statement from Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI, and Oracle on transition to post-quantum cryptography. We support accelerating the migration as soon as possible.</p></article>';
  const editor =
    '<div role="textbox" contenteditable="true" aria-label="Rascunho" data-testid="tweetTextarea_0">Holy moly!</div>';
  if (mode === "quote")
    surface.innerHTML =
      '<section role="dialog"><div role="button">' +
      xPost.replace('<article data-testid="tweet">', '<div>').replace('</article>', '</div>') +
      "</div>" +
      editor +
      "</section>";
  if (mode === "reply")
    surface.innerHTML = '<section role="dialog">' + xPost + editor + "</section>";
  if (mode === "comment")
    surface.innerHTML =
      '<article class="feed-shared-update-v2" data-urn="urn:li:activity:123"><b>Design de produto</b><p lang="pt-BR" class="update-components-text">Testamos a primeira versão com um desenho em papel antes de escrever código.</p><div class="comments-comment-box"><div role="textbox" contenteditable="true" aria-label="Rascunho"></div></div><p class="comments-comment-item__main-content">O papel ajuda a conversar.</p></article>';
}
scenario.onchange = render;
render();
startAngleTap(createAngleContext(site), mock);
