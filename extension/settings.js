document.documentElement.lang = pt ? "pt-BR" : "en";
const $ = (id) => document.getElementById(id);
const copy = {
  heading: tr("Preferências", "Settings"),
  compactLabel: tr("Usar botão só com ícone", "Use an icon-only button"),
  connection: tr("Conexão com a OpenAI", "OpenAI connection"),
  setup: tr(
    "Na pasta do projeto, execute o comando abaixo no terminal. Cole a chave quando o auxiliar pedir. Depois, confira a conexão.",
    "In the project folder, run this command in a terminal. Enter your key at the private prompt, then check the connection.",
  ),
  check: tr("Verificar auxiliar local", "Check local helper"),
  allowMic: tr("Permitir microfone", "Allow microphone"),
  writing: tr("Preferências de escrita", "Writing preferences"),
  langlabel: tr("Idioma dos comentários", "Draft language"),
  auto: tr("Detectar pelo post", "Detect from post"),
  voicelabel: tr(
    "Sua voz e exemplos de comentários que você escreveria (opcional)",
    "Your voice and examples of comments you would write (optional)",
  ),
  privacy: tr("Dados usados a cada pedido", "Data used for each request"),
  privacyText: tr(
    "Quando você pede ideias, o auxiliar envia à sua conta de API da OpenAI o post, seu rascunho, sua orientação, os exemplos de voz e as opções da rodada anterior. O ditado envia a gravação para transcrever. A API pode cobrar pelo uso. As preferências ficam neste navegador.",
    "When you ask for ideas, the helper sends the post, draft, direction, voice examples and previous options to your OpenAI API account. Dictation sends the recording for transcription. API usage may incur charges. Preferences stay in this browser.",
  ),
  imageLabel: tr(
    "Permitir incluir a primeira foto pública compatível (URL enviada à OpenAI)",
    "Allow including the first supported public photo (URL sent to OpenAI)",
  ),
  commentsLabel: tr(
    "Permitir incluir até três comentários visíveis",
    "Allow including up to three visible comments",
  ),
  enable: tr("Ativar os pedidos à minha conta da OpenAI", "Enable requests to my OpenAI account"),
  save: tr("Salvar preferências", "Save preferences"),
};
Object.entries(copy).forEach(([id, value]) => {
  $(id).textContent = value;
});
$("command").textContent = "python3 native/setup.py " + chrome.runtime.id;
async function loadPrefs() {
  const prefs = await chrome.storage.local.get(defaults);
  $("language").value = prefs.language;
  $("voice").value = prefs.voice;
  for (const field of ["image", "comments", "agreed", "iconOnly"]) $(field).checked = prefs[field];
}
$("prefs").addEventListener("submit", async (e) => {
  e.preventDefault();
  await chrome.storage.local.set({
    iconOnly: $("iconOnly").checked,
    language: $("language").value,
    voice: $("voice").value.trim(),
    comments: $("comments").checked,
    image: $("image").checked,
    agreed: $("agreed").checked,
  });
  $("saved").textContent = tr("Preferências salvas.", "Preferences saved.");
});
$("check").addEventListener("click", async () => {
  const result = await chrome.runtime.sendMessage({ op: "status" });
  $("health").textContent = result.ready
    ? tr(
        "Auxiliar conectado e chave configurada. Nenhuma chamada à API.",
        "Helper connected and key configured. No API call made.",
      )
    : errorText(result.error);
});
$("allowMic").onclick = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    $("micStatus").textContent = tr(
      "Microfone liberado. Volte ao post e clique em Ditar.",
      "Microphone ready. Return to the post and choose Dictate.",
    );
  } catch {
    $("micStatus").textContent = tr(
      "Confira o acesso ao microfone no Chrome e no sistema.",
      "Check microphone access in Chrome and your system settings.",
    );
  }
};
loadPrefs();
