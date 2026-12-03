// The preference and the reader's own direction control external lookups.
function webSearchPlan(mode, direction, hasResearch, previous) {
  if (mode === "never") return "";
  const words = String(direction || "").toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'");
  const declined = /\b(?:nao|sem|sin|evita|evite|dispenso|without|don't|do not|no need|skip|no)\b[^.!?]{0,45}\b(?:investig\w*|consult\w*|pesquis\w*|busc\w*|procur\w*|web|internet|online|search\w*|research\w*|look\w* up|brows\w*)\b/;
  if (declined.test(words)) return "";
  const commands = /\b(?:pesquise|busca en (?:la web|internet)|investiga sobre|consulta en (?:la web|internet)|busque|procure (?:na|no|sobre)|(?:confira|verifique|consulte|cheque) (?:na |no |a |o )?(?:web|internet|online)|look (?:it |this )?up|search (?:for|the web|online)|browse the web|fact.check|check online)\b/;
  const requests = /(?:^|[.!?]\s*|\b(?:please|puedes|podrias|pode|poderia|por favor|quero que voce)\s*,?\s*)(?:pesquisa(?:r)?|busca(?:r)?|procura(?:r)?|research|search|google)\s+\S/;
  if (commands.test(words) || requests.test(words)) return "required";
  const needsFacts = /\b(?:recent\w*|atual\w*|reciente\w*|actual\w*|quien es|latest|confirm\w*|who is|quem e)\b/;
  if (mode === "auto" && !hasResearch && (!previous || needsFacts.test(words))) return "auto";
  return "";
}
