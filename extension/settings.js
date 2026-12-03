document.documentElement.lang = uiLanguage;
const $ = (id) => document.getElementById(id);
const copy = {
  heading: t("settings"),
  compactLabel: t("iconOnlyButton"),
  connection: t("openAIConnection"),
  keyLabel: t("openAIKey"),
  changeKey: t("changeKey"),
  saveKey: t("saveKey"),
  cancelKey: t("cancel"),
  openKeys: t("createKeyLink"),
  writing: t("writingPreferences"),
  langlabel: t("draftLanguage"),
  auto: t("detectFromPost"),
  voicelabel: t("voiceLabel"),
  instructionsTitle: t("editorialInstructionsLabel"),
  instructionsHint: t("editorialInstructionsHint"),
  editInstructions: t("edit"),
  saveInstructions: t("saveInstructions"),
  cancelInstructions: t("cancel"),
  resetInstructions: t("restoreDefault"),
  privacy: t("dataUsedForEachRequest"),
  privacyText: t("dataUsageHint"),
  webLabel: t("searchTheWeb"),
  webAsk: t("onlyWhenIAsk"),
  webAuto: t("whenHelpful"),
  webNever: t("never"),
  webHint: t("webSearchHint"),
  imageLabel: t("publicPostPhotos"),
  noPhotos: t("none"),
  firstPhoto: t("firstSupportedPhoto"),
  allPhotos: t("allSupportedPhotos"),
  commentsLabel: t("allowVisibleReplies"),
  enable: t("enableRequests"),
  save: t("savePreferences"),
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
  $("instructionsMode").textContent = custom ? t("custom") : t("default");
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
  $("instructionsStatus").textContent = t("saveDefaultHint");
  $("saveInstructions").focus();
};
async function saveEditorialInstructions() {
  const next = instructionsText.value.trim();
  if (!next) {
    $("instructionsStatus").textContent = t("emptyInstructions");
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
    $("instructionsStatus").textContent = t("savedForTheNextRound");
    $("editInstructions").focus();
    return true;
  } catch {
    instructionsText.readOnly = false;
    $("instructionsStatus").textContent = t("saveFailed");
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
  $("saved").textContent = t("preferencesSaved");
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
    ? t("keyConfigured")
    : result.error === "key" ? t("keySetupHint")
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
