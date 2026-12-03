const t = (key) => chrome.i18n.getMessage(key);
const uiLanguage = t("interfaceLanguage");
const defaults = {
  iconOnly: false,
  language: "auto",
  voice: "",
  comments: false,
  image: false,
  allPhotos: false,
  agreed: false,
  webSearch: "ask",
};
const errors = {
  research: t("researchError"),
  keyFormat: t("keyFormatError"),
  host: t("reloadExtension"),
  key: t("missingKey"),
  auth: t("accessDenied"),
  network: t("networkError"),
  quota: t("quotaError"),
  model: t("modelUnavailable"),
  context: t("missingContext"),
  output: t("incompleteRound"),
  request: t("requestDeclined"),
  micPermission: t("microphonePermissionError"),
  micDevice: t("microphoneUnavailable"),
  micBusy: t("microphoneInUse"),
  audio: t("invalidAudio"),
  large: t("recordingTooLarge"),
  consent: t("consentRequired"),
  provider: t("serviceUnavailable"),
};
function errorText(code) {
  return errors[code] || errors.provider;
}
