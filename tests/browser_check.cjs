// Exercise the real editors with synthetic input in a fresh, offline Chrome profile.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { spawnSync } = require("node:child_process");

const chrome = process.env.ANGLETAP_CHROME || (process.platform === "darwin"
  ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  : "google-chrome");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "angletap-journey-"));
try {
  fs.cpSync(path.join(__dirname, "../extension"), path.join(tmp, "extension"), { recursive: true });
  const test = path.join(tmp, "tests");
  fs.mkdirSync(test);
  fs.copyFileSync(path.join(__dirname, "editor-fixture.js"), path.join(test, "editor-fixture.js"));
  fs.copyFileSync(path.join(__dirname, "prompt-journey.js"), path.join(test, "prompt-journey.js"));
  const settings = path.join(tmp, "extension/settings.html");
  fs.writeFileSync(settings, fs.readFileSync(settings, "utf8").replace('<script src="settings.js">',
    `<script>Object.assign(chrome, parent.promptFixture); window.fetch = parent.promptFixture.fetch;
      function importScripts() {} async function profileKey() { return "fixture"; }</script>
     <script src="search-policy.js"></script><script src="openai.js"></script><script src="background.js"></script><script src="settings.js">`));
  const observer = `<script>const shadows=[];const attach=Element.prototype.attachShadow;
    Element.prototype.attachShadow=function(init){const root=attach.call(this,init);shadows.push(root);return root;};</script>`;
  // Construct only the DOM surfaces used by the regression suite.
  const scripts = ["strings", "search-policy", "context", "composer"]
    .map(name => '<script src="../extension/' + name + '.js"></script>').join("");
  const html = `<!doctype html><meta charset="utf-8"><style>main{max-width:680px;margin:auto}article{padding:16px}[contenteditable]{padding:12px;min-height:62px}</style>
    <main><select id="scenario"><option>quote</option><option>reply</option><option>comment</option></select>
    <section id="surface"></section><output id="result"></output></main>
    ${observer}${scripts}<script src="editor-fixture.js"></script><script src="prompt-journey.js"></script>
    <script>${fs.readFileSync(path.join(__dirname, "journey.js"), "utf8")}</script>`;
  const page = path.join(test, "test.html");
  const settingsHtml = fs.readFileSync(settings, "utf8");
  for (const locale of ["en", "pt_BR", "es"]) {
    const catalog = fs.readFileSync(path.join(tmp, "extension", "_locales", locale, "messages.json"), "utf8");
    const i18n = `<script>chrome.i18n = { getMessage: key => (${catalog})[key]?.message || "" };</script>`;
    fs.writeFileSync(settings, settingsHtml.replace('<script src="strings.js">', () => i18n + '<script src="strings.js">'));
    fs.writeFileSync(page, html.replace(observer, () => i18n + observer));
    const run = spawnSync(chrome, ["--headless", "--disable-gpu", "--disable-extensions", "--no-first-run",
      "--disable-background-networking", "--no-default-browser-check", "--user-data-dir=" + path.join(tmp, locale),
      "--allow-file-access-from-files", "--virtual-time-budget=12000", "--dump-dom", pathToFileURL(page).href],
      { encoding: "utf8", timeout: 70000 });
    if (run.error) throw run.error;
    if (!run.stdout.includes('data-qa="PASS"')) throw Error(locale + " Chrome journey failed: " + (run.stdout.split('id="result"')[1] || run.stderr).slice(0, 380));
    console.log("PASS " + locale + ": editor, settings, dictation, research and insertion");
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
