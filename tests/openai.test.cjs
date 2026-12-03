const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const source = ["instructions.js", "openai.js"].map(name =>
  fs.readFileSync(path.join(__dirname, "../extension", name), "utf8")
).join("\n");

function provider(response, status = 200) {
  const calls = [];
  const messages = require("../extension/_locales/en/messages.json");
  const context = { chrome: { i18n: { getMessage: key => messages[key].message } }, fetch: async (url, init) => {
    calls.push({ url, ...init });
    return Response.json(response, { status });
  }, FormData, Blob, URL, AbortSignal, atob, Uint8Array };
  vm.runInNewContext(source, context);
  return { calls, ...context };
}
function ideas(n) {
  const options = Array.from({ length: n }, (_, i) => ({ label: "Angle " + i, text: "Draft " + i }));
  return { status: "completed", output: [{ content: [{ type: "output_text", text: JSON.stringify({ options }) }] }] };
}
const key = "sk-fixture-unused";
const msg = { mode: "reply", post: "Joint statement", images: [], language: "en", ui: "pt-BR", count: "auto" };

test("refinement keeps post and label languages, permitted photos and the local voice", async () => {
  const { generateIdeas, calls } = provider(ideas(2));
  const photo = "https://pbs.twimg.com/media/photo";
  const images = [photo, photo, "https://user@pbs.twimg.com/media/test", "https://media.licdn.com/dms/image/one", "https://pbs.twimg.com.example/media/no"];
  const result = await generateIdeas({ ...msg, images, direction: "Quero duas.", voice: "Dry", previous: "Earlier" }, key);
  assert.equal(result.options.length, 2);
  const [call] = calls;
  assert.equal(call.url, "https://api.openai.com/v1/responses");
  assert.equal(call.headers.Authorization, "Bearer " + key);
  assert.equal(call.redirect, "error");
  const body = JSON.parse(call.body);
  assert.equal(body.store, false);
  assert.match(body.instructions, /Write every comment in English/);
  assert.match(body.instructions, /Write each label in Brazilian Portuguese/);
  const [text, ...photos] = body.input[0].content;
  assert.deepEqual(photos.map((p) => p.image_url), [photo, images[3]]);
  assert.ok(photos.every((p) => p.detail === "auto"));
  assert.equal(JSON.parse(text.text).direction, "Quero duas.");
});
test("first round requires three, explicit count is enforced and invalid context stays local", async () => {
  const { generateIdeas, calls } = provider(ideas(2));
  assert.equal((await generateIdeas(msg, key)).error, "output");
  assert.equal((await generateIdeas({ ...msg, count: 1 }, key)).error, "output");
  assert.equal((await generateIdeas({ ...msg, post: "", images: ["file:///invalid"] }, key)).error, "context");
  assert.equal(calls.length, 2);
});
test("send WebM via multipart and reject invalid recordings before upload", async () => {
  const { transcribeAudio, calls } = provider({ text: " Quero duas. " });
  const bytes = Buffer.from("1a45dfa300", "hex");
  assert.equal((await transcribeAudio("bad", key)).error, "audio");
  assert.equal((await transcribeAudio(bytes.toString("base64"), key)).text, "Quero duas.");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.openai.com/v1/audio/transcriptions");
  const file = calls[0].body.get("file");
  assert.equal(file.type, "audio/webm");
  assert.equal(file.name, "direction.webm");
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), bytes);
  assert.equal(calls[0].body.get("model"), "gpt-4o-mini-transcribe");
});
test("provider failures return a user-facing code and never echo provider details", async () => {
  for (const [status, code] of [[401, "auth"], [429, "quota"], [503, "provider"]]) {
    const { generateIdeas } = provider({ error: { message: "private diagnostic" } }, status);
    const result = await generateIdeas(msg, key);
    assert.equal(JSON.stringify(result), JSON.stringify({ error: code }));
  }
});

test("search trusts provider citations, requires a completed lookup, and respects photo privacy", async () => {
  const webCall = { type: "web_search_call", status: "completed" };
  const url = "https://example.org/series";
  const data = { status: "completed", output: [webCall, { content: [{ type: "output_text", text: "Series premise.\nAn uncited imagined scene.", annotations: [
    { type: "url_citation", start_index: 5, url, title: "Series guide" }, { type: "url_citation", url: "javascript:example" },
  ] }] }] };
  const { researchPost, calls } = provider(data);
  const result = await researchPost({ post: "they walk among us", direction: "Pesquise sobre 3rd Rock", draft: "private" },
    ["https://evil.example/photo", "https://pbs.twimg.com/media/allowed"], "required", key);
  assert.equal(result.research.sources.length, 1);
  assert.equal(result.research.brief, "Series premise.");
  assert.equal(result.research.sources[0].url, url);
  const request = JSON.parse(calls[0].body);
  assert.equal(request.max_tool_calls, 1);
  assert.equal(request.input[0].content.length, 2);
  assert.ok(!calls[0].body.includes("private"));
  const skipped = provider({ status: "completed", output: [] });
  assert.equal((await skipped.researchPost(msg, [], "required", key)).error, "research");
  assert.equal(Object.keys(await skipped.researchPost(msg, [], "auto", key)).length, 0);
});

test("Spanish drafts and UI labels follow independent language choices", async () => {
  const { generateIdeas, calls } = provider(ideas(2));
  await generateIdeas({ ...msg, count: 2, language: "es", ui: "pt-BR", direction: "Mais curtas" }, key);
  await generateIdeas({ ...msg, count: 2, language: "en", ui: "es", direction: "Más cortas" }, key);
  assert.match(JSON.parse(calls[0].body).instructions, /Write every comment in Spanish/);
  assert.match(JSON.parse(calls[0].body).instructions, /Write each label in Brazilian Portuguese/);
  assert.match(JSON.parse(calls[1].body).instructions, /Write every comment in English/);
  assert.match(JSON.parse(calls[1].body).instructions, /Write each label in Spanish/);
});
