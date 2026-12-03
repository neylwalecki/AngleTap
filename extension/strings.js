const pt = (navigator.languages?.[0] || navigator.language || "en").toLowerCase().startsWith("pt");
const tr = (br, en) => (pt ? br : en);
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
  research: tr("A pesquisa não trouxe fontes verificáveis. Tente reformular o pedido.", "The search returned no verifiable sources. Try rephrasing the request."),
  keyFormat: tr("Confira o formato da chave de API.", "Check the API key format."),
  host: tr("Recarregue a extensão e tente novamente.", "Reload the extension and try again."),
  key: tr("Cole sua chave da OpenAI nas Preferências.", "Enter your OpenAI API key in Settings."),
  auth: tr(
    "A OpenAI recusou a chave ou o acesso ao modelo.",
    "OpenAI declined the key or model access.",
  ),
  network: tr("Sem conexão com a OpenAI. Tente novamente.", "Could not reach OpenAI. Try again."),
  quota: tr(
    "Limite da API atingido. Confira créditos e limites.",
    "API limit reached. Check credits and usage limits.",
  ),
  model: tr("Modelo indisponível para esta chave.", "Model unavailable for this key."),
  context: tr("Confira o texto do post de referência.", "Check the source post text."),
  output: tr("A rodada veio incompleta. Tente novamente.", "The set was incomplete. Try again."),
  request: tr(
    "A API recusou a solicitação. Confira o contexto e tente sem a imagem.",
    "Request declined. Check the source and try without an image.",
  ),
  micPermission: tr(
    "Confira a permissão de microfone do AngleTap no Chrome e o acesso do Chrome ao microfone no sistema.",
    "Check the microphone permission for AngleTap in Chrome and microphone access for Chrome in your system settings.",
  ),
  micDevice: tr(
    "O microfone está indisponível. Confira o dispositivo e tente novamente.",
    "Microphone unavailable. Check your device and try again.",
  ),
  micBusy: tr(
    "Há um ditado em outro editor. Conclua ou cancele essa gravação.",
    "Another editor is recording. Finish or cancel that recording first.",
  ),
  audio: tr("Áudio inválido ou sem fala reconhecida.", "Invalid audio or no speech recognized."),
  large: tr(
    "A gravação ficou muito grande. Tente uma mais curta.",
    "Recording too large. Try a shorter one.",
  ),
  consent: tr(
    "Confira os dados enviados e ative o AngleTap em Preferências.",
    "Review what is sent and enable AngleTap in Settings.",
  ),
  provider: tr("Falha no serviço. Tente novamente.", "Service unavailable. Try again."),
};
function errorText(code) {
  return errors[code] || errors.provider;
}
