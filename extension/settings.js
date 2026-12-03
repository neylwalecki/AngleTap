document.documentElement.lang = pt ? "pt-BR" : "en";
const $ = (id) => document.getElementById(id);
const copy = {
  heading: tr("Preferências", "Settings"),
  compactLabel: tr("Usar botão só com ícone", "Use an icon-only button"),
  connection: tr("Conexão com a OpenAI", "OpenAI connection"),
  keyLabel: tr("Chave de API da OpenAI", "OpenAI API key"),
  changeKey: tr("Trocar chave", "Change key"),
  saveKey: tr("Salvar chave", "Save key"),
  cancelKey: tr("Cancelar", "Cancel"),
  openKeys: tr("Criar uma chave na OpenAI ↗", "Create an OpenAI API key ↗"),
  writing: tr("Preferências de escrita", "Writing preferences"),
  langlabel: tr("Idioma dos comentários", "Draft language"),
  auto: tr("Detectar pelo post", "Detect from post"),
  voicelabel: tr(
    "Sua voz e exemplos de comentários que você escreveria (opcional)",
    "Your voice and examples of comments you would write (optional)",
  ),
  instructionsTitle: tr("Instruções do AngleTap", "AngleTap instructions"),
  instructionsHint: tr("Defina como o AngleTap sugere comentários. Você pode escrever em português ou em inglês.", "Choose how AngleTap suggests comments. You can write in English or Portuguese."),
  editInstructions: tr("Editar", "Edit"),
  saveInstructions: tr("Salvar instruções", "Save instructions"),
  cancelInstructions: tr("Cancelar", "Cancel"),
  resetInstructions: tr("Restaurar padrão", "Restore default"),
  privacy: tr("Dados usados a cada pedido", "Data used for each request"),
  privacyText: tr(
    "Quando você pede ideias, o AngleTap envia à sua conta de API da OpenAI o post, seu rascunho, sua orientação, os exemplos de voz e as opções da rodada anterior. O ditado envia a gravação para transcrever. A API pode cobrar pelo uso. As preferências ficam neste navegador.",
    "When you ask for ideas, AngleTap sends the post, draft, direction, voice examples and previous options to your OpenAI API account. Dictation sends the recording for transcription. API usage may incur charges. Preferences stay in this browser.",
  ),
  webLabel: tr("Pesquisar na web", "Search the web"),
  webAsk: tr("Só quando eu pedir", "Only when I ask"),
  webAuto: tr("Quando ajudar", "When helpful"),
  webNever: tr("Nunca", "Never"),
  webHint: tr("Para pedir, escreva ou dite “pesquise sobre…”. A busca usa o post, as fotos permitidas e sua orientação. A OpenAI pode cobrar pela pesquisa.", "Type or dictate “search for…” to request a lookup. Search uses the post, permitted photos and your direction. OpenAI may charge for web searches."),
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
let savedInstructions;
const instructionsText = $("instructionsText");
function displayInstructions(editing = false) {
  const custom = savedInstructions !== commentInstructions;
  instructionsText.value = savedInstructions;
  instructionsText.readOnly = !editing;
  $("instructionsMode").textContent = custom ? tr("Personalizado", "Custom") : tr("Padrão", "Default");
  $("editInstructions").disabled = false;
  $("editInstructions").hidden = editing;
  $("saveInstructions").hidden = !editing;
  $("cancelInstructions").hidden = !editing;
  $("resetInstructions").hidden = !custom && !editing;
}
$("editInstructions").onclick = () => {
  displayInstructions(true);
  $("instructionsStatus").textContent = "";
  instructionsText.focus();
};
$("cancelInstructions").onclick = () => {
  displayInstructions();
  $("instructionsStatus").textContent = "";
  $("editInstructions").focus();
};
$("resetInstructions").onclick = () => {
  displayInstructions(true);
  instructionsText.value = commentInstructions;
  $("instructionsStatus").textContent = tr("Salve para aplicar o padrão.", "Save to apply the default.");
  $("saveInstructions").focus();
};
async function saveEditorialInstructions() {
  const next = instructionsText.value.trim();
  if (!next) {
    $("instructionsStatus").textContent = tr("Escreva uma instrução ou restaure o padrão.", "Enter instructions or restore the default.");
    instructionsText.focus();
    return false;
  }
  const actions = [$("saveInstructions"), $("cancelInstructions"), $("resetInstructions")];
  actions.forEach(button => button.disabled = true);
  instructionsText.readOnly = true;
  try {
    if (next === commentInstructions) await chrome.storage.local.remove("editorialInstructions");
    else await chrome.storage.local.set({ editorialInstructions: next });
    savedInstructions = next;
    displayInstructions();
    $("instructionsStatus").textContent = tr("Salvo para a próxima rodada.", "Saved for the next round.");
    $("editInstructions").focus();
    return true;
  } catch {
    instructionsText.readOnly = false;
    $("instructionsStatus").textContent = tr("Não foi possível salvar. Tente novamente.", "Could not save. Try again.");
  } finally {
    actions.forEach(button => button.disabled = false);
  }
}
$("saveInstructions").onclick = saveEditorialInstructions;
async function loadPrefs() {
  const prefs = await chrome.storage.local.get({ ...defaults, editorialInstructions: "" });
  savedInstructions = prefs.editorialInstructions || commentInstructions;
  displayInstructions();
  $("webSearch").value = prefs.webSearch;
  $("photos").value = prefs.image ? (prefs.allPhotos ? "all" : "first") : "off";
  $("language").value = prefs.language;
  $("voice").value = prefs.voice;
  for (const field of ["comments", "agreed", "iconOnly"]) $(field).checked = prefs[field];
}
$("prefs").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!$("saveInstructions").hidden && ($("saveInstructions").disabled || !(await saveEditorialInstructions()))) return;
  await chrome.storage.local.set({
    iconOnly: $("iconOnly").checked,
    language: $("language").value,
    webSearch: $("webSearch").value,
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
  $("changeKey").hidden = !result.ready;
  $("keyForm").hidden = false;
  $("secret").value = "";
  $("secret").readOnly = Boolean(result.ready);
  $("secret").placeholder = result.ready ? "••••••••••••" : "sk-…";
  $("saveKey").hidden = Boolean(result.ready);
  $("cancelKey").hidden = true;
  $("health").textContent = result.ready
    ? tr("Chave configurada neste perfil do Chrome.", "Key configured in this Chrome profile.")
    : result.error === "key" ? tr("Cole sua chave para usar a API da OpenAI neste perfil do Chrome.", "Paste your key to use the OpenAI API in this Chrome profile.")
    : errorText(result.error);
}
$("changeKey").onclick = () => {
  $("secret").readOnly = false;
  $("secret").placeholder = "sk-…";
  $("saveKey").hidden = false;
  $("cancelKey").hidden = false;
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
  if ($("saveKey").disabled || $("secret").readOnly) return;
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
loadPrefs();
