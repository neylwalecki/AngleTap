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
  fs.copyFileSync(path.join(__dirname, "demo.js"), path.join(test, "demo.js"));
  fs.copyFileSync(path.join(__dirname, "prompt-journey.js"), path.join(test, "prompt-journey.js"));
  const settings = path.join(tmp, "extension/settings.html");
  fs.writeFileSync(settings, fs.readFileSync(settings, "utf8").replace('<script src="settings.js">',
    `<script>Object.assign(chrome, parent.promptFixture); window.fetch = parent.promptFixture.fetch;
      function importScripts() {} async function profileKey() { return "fixture"; }</script>
     <script src="search-policy.js"></script><script src="openai.js"></script><script src="background.js"></script><script src="settings.js">`));
  const observer = `<script>const shadows=[];const attach=Element.prototype.attachShadow;
    Element.prototype.attachShadow=function(init){const root=attach.call(this,init);shadows.push(root);return root;};</script>`;
  const html = fs.readFileSync(path.join(__dirname, "demo.html"), "utf8")
    .replace('<script src="../extension/strings.js">', observer + '<script src="../extension/strings.js">')
    .replace("</html>", () => '<script src="prompt-journey.js"></script><script>' + fs.readFileSync(path.join(__dirname, "journey.js"), "utf8") + "</script></html>");
  const page = path.join(test, "test.html");
  fs.writeFileSync(page, html);
  const run = spawnSync(chrome, ["--headless", "--disable-gpu", "--disable-extensions", "--no-first-run",
    "--disable-background-networking", "--no-default-browser-check", "--user-data-dir=" + path.join(tmp, "profile"),
    "--allow-file-access-from-files", "--virtual-time-budget=12000", "--dump-dom", pathToFileURL(page).href],
    { encoding: "utf8", timeout: 70000 });
  if (run.error) throw run.error;
  if (!run.stdout.includes('data-qa="PASS"')) throw Error("Chrome journey failed: " + (run.stdout.split('id="result"')[1] || run.stderr).slice(0, 380));
  console.log("PASS: X and LinkedIn editors, refinement, dictation states, media, insertion, undo and saved prompts, web citations and reuse on a shorter rewrite.");
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
