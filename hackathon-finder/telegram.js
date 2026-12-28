// Telegram alerts subscribe button. Preferences travel in the bot deep link,
// so /start in Telegram saves them with no form and no account on this site.
// Set BOT_USERNAME to the real @BotFather username at deploy time, see
// telegram-worker/SETUP.md. No bot token ever belongs in this file.
export const BOT_USERNAME = "HackathonFinderBot";

export function encodePrefs(prefs) {
  // Same compact pipe format the worker decodes, base64url for the deep link.
  const raw = [(prefs.country || "").replace(/\s+/g, "_"), (prefs.keywords || []).join(","),
    prefs.cashOnly ? 1 : 0, Number(prefs.minPrize) || 0,
    Number(prefs.withinDays) || 30, prefs.soloOnly ? 1 : 0].join("|");
  return btoa(unescape(encodeURIComponent(raw)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "").slice(0, 64);
}

export function telegramLink(prefs, bot = BOT_USERNAME) {
  return "https://t.me/" + bot + "?start=" + encodePrefs(prefs);
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    const btn = document.querySelector("#tg-subscribe");
    if (!btn) return;
    const countrySel = document.querySelector("#tg-country");
    const mainSel = document.querySelector("#f-country");
    if (countrySel && mainSel && !countrySel.options.length) {
      for (const o of mainSel.options) countrySel.add(new Option(o.text, o.value));
    }
    btn.addEventListener("click", () => {
      const prefs = {
        country: countrySel && countrySel.value !== "Any country" ? countrySel.value : "",
        keywords: (document.querySelector("#tg-keywords")?.value || "").split(",").map(s => s.trim()).filter(Boolean),
        cashOnly: !!document.querySelector("#tg-cash")?.checked,
        minPrize: Number(document.querySelector("#tg-min")?.value) || 0,
        withinDays: Number(document.querySelector("#tg-days")?.value) || 30,
        soloOnly: !!document.querySelector("#tg-solo")?.checked,
      };
      window.open(telegramLink(prefs), "_blank", "noopener");
      const status = document.querySelector("#tg-status");
      if (status) status.textContent = "Telegram should open with your preferences ready. Press Start in the bot to turn alerts on. You can change them any time with /prefs, and /stop turns them off.";
    });
  });
}
