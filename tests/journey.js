(async () => {
  const result = document.querySelector("#result");
  const wait = (ms = 240) => new Promise((r) => setTimeout(r, ms));
  const check = (valid, why) => {
    if (!valid) throw Error(why);
  };
  const current = () => shadows.findLast((s) => s.host.isConnected);
  const editor = () => surface.querySelector('[contenteditable="true"]');
  const btn = (shadow, cls) => shadow.querySelector(cls);
  try {
    for (const mode of ["quote", "reply", "comment"]) {
      scenario.value = mode;
      render();
      await wait();
      const shadow = current();
      check(shadow, "Missing trigger for " + mode);
      btn(shadow, ".trigger").click();
      await wait();
      const req = requests.at(-1);
      check(
        req.mode === mode && req.language === (mode === "comment" ? "pt-BR" : "en"),
        "Wrong target or language: " + mode,
      );
      check(
        req.post.includes(mode === "comment" ? "desenho" : "cryptography"),
        "Wrong post: " + mode,
      );
      check(Boolean(req.comments) === (mode === "comment"), "Conversation scope");
      const choices = () => shadow.querySelectorAll(".choice");
      check(choices().length === 3, "Missing initial angles");
      const before = editor().innerText;
      choices()[0].click();
      check(
        editor()
          .innerText.toLowerCase()
          .includes(mode === "comment" ? "detalhe" : "post-quantum"),
        "First insert " + mode + ": " + editor().innerText,
      );
      choices()[1].click();
      check(editor().innerText.includes(mode === "comment" ? "momento" : "group"), "Swap");
      btn(shadow, ".foot button").click();
      check(
        (editor().innerHTML === "<br>" ? "" : editor().innerText) === before,
        "Restore " +
          mode +
          " expected=" +
          JSON.stringify(before) +
          " got=" +
          JSON.stringify(editor().innerText),
      );
      const direction = shadow.querySelector(".panel > textarea");
      direction.value = "quero falar dos detalhes";
      const n = shadow.querySelectorAll("select")[1];
      n.value = "2";
      btn(shadow, ".primary").click();
      editor().textContent = "Minha edição durante a geração";
      await wait();
      check(
        choices().length === 2 && requests.at(-1).direction === direction.value,
        "Text refinement",
      );
      choices()[0].click();
      const confirm = shadow.querySelector(".panel > div:last-child");
      check(!confirm.hidden && editor().innerText.includes("Minha edição"), "Late edit protected");
      confirm.querySelector("button").click();
      btn(shadow, ".foot button").click();
      check(editor().innerText.includes("Minha edição"), "Late edit recovered");
      let micTarget;
      const send = mock.runtime.sendMessage;
      mock.runtime.sendMessage = async (msg) => {
        if (msg.op === "mic") {
          micTarget = msg.editor;
          return {};
        }
        return send(msg);
      };
      btn(shadow, ".icon").click();
      await wait(10);
      let received;
      listeners[0](
        { op: "dictated", editor: micTarget, text: "Quero duas novas opções." },
        {},
        (reply) => {
          received = reply.ok;
        },
      );
      check(received && direction.value.includes("duas novas"), "Transcript to correct editor");
      n.value = "auto";
      btn(shadow, ".primary").click();
      await wait();
      check(choices().length === 2, "Spoken count");
      mock.runtime.sendMessage = async () => ({ error: "quota" });
      btn(shadow, ".primary").click();
      await wait();
      check(
        choices().length === 2 && editor().innerText.includes("Minha edição"),
        "Failure recovery",
      );
      mock.runtime.sendMessage = send;
      const languages = shadow.querySelectorAll("select")[0];
      languages.value = "pt-BR";
      btn(shadow, ".primary").click();
      await wait();
      check(requests.at(-1).language === "pt-BR", "Language override");
      if (mode === "quote") {
        const oldRequests = requests.length;
        btn(shadow, ".primary").click();
        scenario.value = "reply";
        render();
        await wait();
        check(
          !shadow.host.isConnected &&
            !current().querySelector(".choice") &&
            requests.length === oldRequests + 1,
          "Stale suggestions crossed editors",
        );
      }
    }
    result.dataset.qa = "PASS";
    result.textContent = "PASS";
  } catch (e) {
    result.textContent = e.message;
  }
})();
