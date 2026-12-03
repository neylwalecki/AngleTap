document.documentElement.lang = pt ? "pt-BR" : "en";
const $ = (id) => document.getElementById(id);
const copy = {
  heading: tr("Preferências", "Settings"),
  compactLabel: tr("Usar botão só com ícone", "Use an icon-only button"),
  connection: tr("Conexão com a OpenAI", "OpenAI connection"),
  setup: tr(
    "Instale o auxiliar uma vez para guardar a chave neste computador. Na pasta do projeto, execute o comando abaixo e depois clique em Verificar instalação.",
    "Install the helper once to keep the key on this computer. Run this command from the project folder, then choose Check installation.",
  ),
  check: tr("Verificar instalação", "Check installation"),
  keyLabel: tr("Chave de API da OpenAI", "OpenAI API key"),
  changeKey: tr("Trocar chave", "Change key"),
  saveKey: tr("Salvar chave neste computador", "Save key on this computer"),
  cancelKey: tr("Cancelar", "Cancel"),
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
  imageLabel: tr("Fotos públicas do post enviadas à OpenAI", "Public post photos sent to OpenAI"),
  noPhotos: tr("Nenhuma", "None"),
  firstPhoto: tr("Primeira foto compatível", "First supported photo"),
  allPhotos: tr("Todas as fotos compatíveis", "All supported photos"),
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
  $("photos").value = prefs.image ? (prefs.allPhotos ? "all" : "first") : "off";
  $("language").value = prefs.language;
  $("voice").value = prefs.voice;
  for (const field of ["comments", "agreed", "iconOnly"]) $(field).checked = prefs[field];
}
$("prefs").addEventListener("submit", async (e) => {
  e.preventDefault();
  await chrome.storage.local.set({
    iconOnly: $("iconOnly").checked,
    language: $("language").value,
    voice: $("voice").value.trim(),
    comments: $("comments").checked,
    image: $("photos").value !== "off",
    allPhotos: $("photos").value === "all",
    agreed: $("agreed").checked,
  });
  $("saved").textContent = tr("Preferências salvas.", "Preferences saved.");
});
async function connectionStatus() {
  const result = await chrome.runtime.sendMessage({ op: "status" }).catch(() => ({ error: "host" }));
  const installed = result.ready || ["key", "permissions"].includes(result.error);
  $("install").hidden = installed;
  $("changeKey").hidden = !result.ready;
  $("keyForm").hidden = !installed || result.ready;
  $("cancelKey").hidden = !result.ready;
  $("health").textContent = result.ready
    ? tr("Chave configurada neste computador.", "Key configured on this computer.")
    : result.error === "key" ? tr("Auxiliar pronto. Cole sua chave abaixo.", "Helper ready. Enter your key below.")
    : errorText(result.error);
}
$("check").onclick = connectionStatus;
$("changeKey").onclick = () => {
  $("keyForm").hidden = false;
  $("changeKey").hidden = true;
  $("secret").focus();
};
$("cancelKey").onclick = () => {
  $("secret").value = "";
  $("keyMessage").textContent = "";
  connectionStatus();
};
$("keyForm").onsubmit = async (event) => {
  event.preventDefault();
  if ($("saveKey").disabled) return;
  $("saveKey").disabled = true;
  $("cancelKey").disabled = true;
  const key = $("secret").value.trim();
  $("secret").value = "";
  try {
    const response = await chrome.runtime.sendMessage({ op: "setKey", key });
    $("keyMessage").textContent = response.ready ? "" : errorText(response.error);
    if (response.ready) await connectionStatus();
  } catch {
    $("keyMessage").textContent = errorText("host");
  } finally {
    $("saveKey").disabled = false;
    $("cancelKey").disabled = false;
  }
};
connectionStatus();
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
