// Mounts the Open Agentic browser runtime in the assistant section.
import { App } from "./app.js?v=20261228c";
import { ChatFollow } from "./chat-follow.js?v=20261228c";

export class AssistantMount {
  static GREETING = "Tell me your skills, country and how soon you want to build. I search live multi source listings, flag non cash prizes and eligibility gates, and plan your entry. Joining always waits for your approval.";

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    AssistantMount.prepareDeveloperDetails();
    try {
      const { boot } = await import("./runtime/index.js?v=20261228e");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      ChatFollow.start(document.querySelector("#agent-app"));
      AssistantMount.syncDeveloperDetails();
      const needsKey = !booted.engine.mockLLM && !booted.engine.publisherFundedLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      status.textContent = needsKey
        ? "Assistant needs your AI provider key. Add it in AI model settings below. The filters above work without a key."
        : "Assistant connected to this page.";
      if (!needsKey) {
        const first = document.querySelector("#ns-msgs .ns-msg.bot");
        if (first) first.textContent = AssistantMount.GREETING;
      }
      return booted.engine;
    } catch (error) {
      status.textContent = "The assistant could not load. The filters above still work.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  // Developer graph and log start collapsed on every normal load. A saved
  // developer preference from an earlier visit must not reopen them; only an
  // explicit ?dev=1 link does. The chat itself stays outside the disclosure.
  static prepareDeveloperDetails() {
    if (new URLSearchParams(window.location.search).get("dev") === "1") return;
    try { window.localStorage.setItem("nsweb-dev", "0"); } catch {}
  }

  // Keep the Developer details disclosure and the runtime Developer button in
  // step, whichever one the visitor uses.
  static syncDeveloperDetails() {
    const app = document.querySelector("#agent-app");
    const details = document.querySelector(".developer-details");
    const toggle = document.querySelector("#ns-devtoggle");
    if (!app || !details || !toggle) return;
    if (app.dataset.dev !== "true") details.open = false;
    toggle.addEventListener("click", () => {
      details.open = app.dataset.dev === "true";
    });
    details.addEventListener("toggle", () => {
      if (details.open !== (app.dataset.dev === "true")) toggle.click();
    });
  }

  // Own confirmation words for the join approval gate. Everything else uses the runtime dialog.
  static async review(items) {
    const own = items.length === 1 && items[0].action === "request_join_approval"
      && items[0].origin === new URL(document.URL).origin;
    if (!own) return AssistantMount.defaultReview(items);
    const check = App.page.checkJoin(items[0].arguments || {});
    if (!check.ok) throw new Error(check.reason);
    return new Promise((resolve) => {
      const dialog = document.createElement("dialog");
      dialog.setAttribute("aria-labelledby", "join-review-title");
      const heading = document.createElement("h2");
      heading.id = "join-review-title";
      heading.textContent = "Request approval to join " + check.name + "?";
      const sentence = document.createElement("p");
      sentence.textContent = "Hackathon: " + check.name + " (" + (items[0].arguments || {}).id + ") on this site. This records a request in a demo store only. It does not register you, agree to rules, or submit anything. A human decides next.";
      const confirm = document.createElement("button");
      confirm.textContent = "Request approval";
      confirm.className = "primary";
      confirm.addEventListener("click", () => dialog.close("confirm"));
      const decline = document.createElement("button");
      decline.textContent = "Do not request";
      decline.addEventListener("click", () => dialog.close("decline"));
      dialog.append(heading, sentence, decline, confirm);
      dialog.addEventListener("close", () => { dialog.remove(); resolve(dialog.returnValue === "confirm"); });
      document.body.append(dialog);
      dialog.showModal();
    });
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
