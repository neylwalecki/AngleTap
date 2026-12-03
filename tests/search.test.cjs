const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const runtime = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../extension/search-policy.js"), "utf8"), runtime);
test("only the reader can opt into a lookup, rewrites reuse research and Never takes precedence", () => {
  const plan = runtime.webSearchPlan;
  for (const direction of ["Pesquise sobre a série", "Pode pesquisar os personagens?", "Please look up Harry Solomon"]) {
    assert.equal(plan("ask", direction, false, ""), "required");
    assert.equal(plan("never", direction, false, ""), "");
  }
  for (const direction of ["", "Obrigado pela pesquisa sobre Ohio", "Não quero que pesquise", "Don't search the web"]) {
    assert.equal(plan("ask", direction, false, ""), "");
  }
  assert.equal(plan("auto", "", false, ""), "auto");
  assert.equal(plan("auto", "Deixa mais curto", true, "Previous drafts"), "");
  assert.equal(plan("ask", "Deixa mais curto", true, "Previous drafts"), "");
});
