const app = document.getElementById("app");
const topnav = document.getElementById("topnav");
const toastEl = document.getElementById("toast");
let state = { seller: null, csrfToken: "", config: null };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const naira = (v) => v ? "₦" + Number(v).toLocaleString("en-NG") : "";
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), 3400);
}
async function api(path, options = {}) {
  const res = await fetch(path, {
    method: options.method || "GET",
    headers: { "Content-Type": "application/json", ...(state.csrfToken ? { "X-CSRF-Token": state.csrfToken } : {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}
function go(path) { history.pushState({}, "", path); render(); window.scrollTo(0, 0); }
document.addEventListener("click", (e) => {
  const link = e.target.closest("[data-nav]");
  if (!link) return;
  const target = link.getAttribute("href");
  if (target && target.startsWith("/")) { e.preventDefault(); go(target); }
});
window.addEventListener("popstate", render);

function renderNav() {
  if (state.seller) {
    topnav.innerHTML = `
      <a href="/app" data-nav="app">My inbox</a>
      <button class="link" id="logout-btn" type="button">Log out</button>`;
    document.getElementById("logout-btn").addEventListener("click", async () => {
      await api("/api/auth/logout", { method: "POST" }).catch(() => {});
      state.seller = null; state.csrfToken = "";
      go("/");
    });
  } else {
    topnav.innerHTML = `
      <a href="/login" data-nav="login">Log in</a>
      <a class="cta" href="/signup" data-nav="signup">Start free</a>`;
  }
}

function sandboxNotice() {
  if (!state.config?.sandboxMode) return "";
  const join = state.config.sandboxJoinCode;
  const number = state.config.sharedWhatsappNumber;
  return `<div class="notice" role="note">
    <p><strong>Early access note.</strong> LeadRescue is running on a WhatsApp test number while our permanent business number is being approved.
    ${join && number ? `The first time, a customer sends <code class="inline">join ${esc(join)}</code> to <code class="inline">+${esc(number)}</code> on WhatsApp, then taps your link as normal. After that one step, everything works the same.` : "One short join step applies the first time a customer messages us."}
    Your account, code and leads carry over when the permanent number goes live.</p>
  </div>`;
}

function viewHome() {
  app.innerHTML = `
  <section class="hero">
    <div>
      <h1>Stop losing buyers in your WhatsApp.</h1>
      <p class="lede">You get many messages. Some people are ready to pay today, others are just checking. LeadRescue ranks every customer who messages you, <mark>hottest buyer first</mark>, so you always reply in the right order.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/signup" data-nav="signup">Create my free account</a>
        <a class="btn btn-ghost" href="/#how" data-nav="how">See how it works</a>
      </div>
      <p class="free-note">Free to use. No card. Premium plans come later if you grow with it.</p>
    </div>
    <div class="ledger" aria-label="Example ranked buyer list">
      <div class="ledger-head"><strong>Reply in this order</strong><span>Example inbox</span></div>
      <div class="ledger-row"><div class="score hot">85</div><div><div class="who">Chinedu, Kano</div><div class="what">Toyota Sienna, wants inspection tomorrow</div></div><div class="money">₦9,500,000</div></div>
      <div class="ledger-row"><div class="score hot">85</div><div><div class="who">Aisha, Ikeja</div><div class="what">GPS tracker, ready to pay today</div></div><div class="money"></div></div>
      <div class="ledger-row"><div class="score hot">73</div><div><div class="who">Ibrahim, Wuse</div><div class="what">CCTV camera, asking delivery</div></div><div class="money">₦350,000</div></div>
      <div class="ledger-row"><div class="score warm">57</div><div><div class="who">Funmi, Ibadan</div><div class="what">Ankara dress, needs it this weekend</div></div><div class="money">₦25,000</div></div>
      <div class="ledger-row"><div class="score cold">0</div><div><div class="who">Blessing</div><div class="what">Just checking lace price, no rush</div></div><div class="money"></div></div>
      <p class="ledger-foot free-note">Every score shows its reasons. No guessing.</p>
    </div>
  </section>

  <section class="section" id="how">
    <h2>How it works</h2>
    <p class="lede">You do not copy messages. You do not export chats. Your customers message one number through your link, and LeadRescue does the sorting.</p>
    <div class="steps">
      <div class="step"><span class="step-no">Step 1</span><h3>Create your free account</h3><p>You get your own seller code and customer link in under a minute. The link already contains your code.</p></div>
      <div class="step"><span class="step-no">Step 2</span><h3>Share your link</h3><p>Put it in your Instagram bio, TikTok, WhatsApp status and receipts. Customers tap it and message the LeadRescue WhatsApp number. Their first message carries your code, so we know they are your customer. After that, their messages reach you automatically.</p></div>
      <div class="step"><span class="step-no">Step 3</span><h3>Reply hottest first</h3><p>Open LeadRescue. The buyer most ready to pay is on top, with budget, location and a ready reply. Edit it if you like, send it back on WhatsApp from inside the app, and the next buyer moves up.</p></div>
    </div>
    ${sandboxNotice()}
  </section>

  <section class="section">
    <h2>Questions sellers ask</h2>
    <div class="faq">
      <div><h3>Is it really free?</h3><p>Yes. Create an account, share your link and use the ranked inbox free. Later we may add premium features for growing businesses. Your leads stay yours either way.</p></div>
      <div><h3>Do customers need an app?</h3><p>No. They use the WhatsApp already on their phone. They tap your link and send a message like normal.</p></div>
      <div><h3>How does it know who is serious?</h3><p>It reads what the customer wrote. Budget, location, phone number, urgency words like today or ready to pay, and clear product requests all raise the score. Every lead shows the exact reasons.</p></div>
      <div><h3>Does it reply by itself?</h3><p>No. It prepares the reply, you read it and tap send. Prices, negotiation and promises stay with you, where they belong.</p></div>
      <div><h3>What if a customer messages again?</h3><p>Their new message joins the same lead and the score updates. You see the full conversation in one place.</p></div>
      <div><h3>Who can see my leads?</h3><p>Only you, after logging in. Other sellers never see your customers.</p></div>
    </div>
  </section>

  <section class="final-cta">
    <h2>Your next buyer is already in your messages.</h2>
    <p>Set up your free link now and start answering in the right order.</p>
    <div class="hero-actions"><a class="btn btn-wa" href="/signup" data-nav="signup">Start free today</a></div>
  </section>`;
}

function authForm(mode) {
  const isSignup = mode === "signup";
  app.innerHTML = `
  <div class="auth-wrap">
    <h1 style="font-size:32px">${isSignup ? "Create your free account" : "Welcome back"}</h1>
    <p class="lede" style="font-size:17px">${isSignup ? "Get your seller code and customer link in under a minute." : "Log in to see who to reply to first."}</p>
    <div id="auth-error"></div>
    <form id="auth-form" novalidate>
      ${isSignup ? `<div class="field"><label for="businessName">Business name</label>
        <input id="businessName" name="businessName" autocomplete="organization" placeholder="For example, Ada Fabrics" required></div>` : ""}
      <div class="field"><label for="email">Email</label>
        <input id="email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com" required></div>
      <div class="field"><label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="${isSignup ? "new-password" : "current-password"}" ${isSignup ? 'minlength="8"' : ""} required>
        ${isSignup ? '<p class="hint">At least 8 characters.</p>' : ""}</div>
      <button class="btn btn-primary" type="submit" id="auth-submit">${isSignup ? "Create free account" : "Log in"}</button>
    </form>
    <p class="auth-switch">${isSignup ? 'Already have an account? <a href="/login" data-nav="login">Log in</a>' : 'New here? <a href="/signup" data-nav="signup">Create a free account</a>'}</p>
  </div>`;
  document.getElementById("auth-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("auth-submit");
    const errBox = document.getElementById("auth-error");
    btn.disabled = true; btn.textContent = isSignup ? "Creating your account..." : "Logging in...";
    const body = {
      email: document.getElementById("email").value,
      password: document.getElementById("password").value,
    };
    if (isSignup) body.businessName = document.getElementById("businessName").value;
    try {
      const data = await api(isSignup ? "/api/auth/signup" : "/api/auth/login", { method: "POST", body });
      state.seller = data.seller; state.csrfToken = data.csrfToken;
      renderNav();
      toast(isSignup ? "Account created. Here is your customer link." : "Welcome back.");
      go("/app");
    } catch (err) {
      errBox.innerHTML = `<div class="form-error" role="alert">${esc(err.message)}</div>`;
      btn.disabled = false; btn.textContent = isSignup ? "Create free account" : "Log in";
    }
  });
}

function leadCard(lead) {
  const reasons = (lead.reasons || []).slice(0, 4).map((r) =>
    `<span class="reason"><b>${r.points > 0 ? "+" : ""}${r.points}</b> ${esc(r.label)}</span>`).join("");
  return `<button class="lead-card" type="button" data-lead="${lead.id}">
    <div class="lead-top">
      <div class="score ${lead.band}">${lead.score}</div>
      <div>
        <div class="lead-name">${esc(lead.name || "WhatsApp customer")}${lead.location ? `, ${esc(lead.location)}` : ""}</div>
        <div class="lead-meta">${esc(lead.product || "General enquiry")}${lead.budget ? ` · budget ${naira(lead.budget)}` : ""} · ${lead.messageCount} message${lead.messageCount === 1 ? "" : "s"}</div>
      </div>
      <div class="band-wrap"><span class="band-tag ${lead.band}">${lead.band}</span> <span class="status-tag">${esc(lead.status)}</span></div>
    </div>
    <p class="lead-raw">${esc(lead.raw)}</p>
    ${reasons ? `<div class="reasons">${reasons}</div>` : ""}
  </button>`;
}

async function viewApp() {
  if (!state.seller) { go("/login"); return; }
  app.innerHTML = `<p class="lede" style="padding:32px 0">Loading your inbox...</p>`;
  let data;
  try { data = await api("/api/leads"); }
  catch (err) { app.innerHTML = `<div class="form-error">${esc(err.message)}</div>`; return; }
  state.seller = data.seller;
  const { leads, stats, seller } = data;
  const next = leads.find((l) => l.status === "new");
  const linkReady = Boolean(seller.customerLink);

  app.innerHTML = `
  <div class="app-head">
    <div><h1>${esc(seller.businessName)}</h1>
    <p class="sub">Your code is <span class="seller-code">${esc(seller.sellerCode)}</span> · Free plan</p></div>
    <button class="btn btn-ghost" id="refresh-btn" type="button">Refresh inbox</button>
  </div>

  <section class="share-card">
    <h2>Share this link with your customers</h2>
    <p>Put it in your Instagram bio, TikTok, WhatsApp status and receipts. When a customer taps it and sends the message, they land in your inbox below, ranked.</p>
    ${linkReady ? `<div class="share-row">
      <input id="customer-link" readonly value="${esc(seller.customerLink)}" aria-label="Your customer link">
      <button class="btn btn-wa" id="copy-link" type="button">Copy link</button>
      <a class="btn btn-ghost" href="${esc(seller.customerLink)}" target="_blank" rel="noopener">Test it on WhatsApp</a>
    </div>` : `<p><strong>Your link appears here once the LeadRescue WhatsApp number is connected on the server.</strong> Your code ${esc(seller.sellerCode)} is already reserved.</p>`}
    ${state.config?.sandboxMode ? `<p style="margin-top:14px">Early access: the first time a customer messages us, WhatsApp asks them to send <code class="inline">join ${esc(state.config.sandboxJoinCode)}</code> once. After that, your link works normally. This step goes away when our permanent business number is approved.</p>` : ""}
  </section>

  <div class="stats">
    <div class="stat"><div class="num hot-num">${stats.hot}</div><div class="lab">Hot buyers waiting</div></div>
    <div class="stat"><div class="num">${stats.waiting}</div><div class="lab">Waiting for reply</div></div>
    <div class="stat"><div class="num">${stats.total}</div><div class="lab">Total leads</div></div>
    <div class="stat"><div class="num">${naira(stats.potential) || "₦0"}</div><div class="lab">Budget on the table</div></div>
  </div>

  ${next ? `<section class="next-card">
    <h2>Reply next: ${esc(next.name || "WhatsApp customer")} (${next.score} ${next.band})</h2>
    <p>${esc(next.product || "General enquiry")}${next.budget ? `, budget ${naira(next.budget)}` : ""}${next.location ? `, ${esc(next.location)}` : ""}. ${esc(next.urgency || "")}</p>
    <button class="btn btn-primary" type="button" data-lead="${next.id}">Open and reply on WhatsApp</button>
  </section>` : ""}

  <h2 style="margin:8px 0 16px">Your leads, hottest first</h2>
  ${leads.length ? `<div class="lead-list">${leads.map(leadCard).join("")}</div>` : `
  <div class="empty">
    <h3>No leads yet</h3>
    <p>Share your link above. The first customer who messages through it appears here, ranked by how ready they are to buy.</p>
    <p>You can also paste an enquiry you already received:</p>
    <div style="max-width:560px;margin:16px auto 0;text-align:left">
      <label for="manual-text">Customer message</label>
      <textarea id="manual-text" placeholder="Paste the WhatsApp or Instagram enquiry here"></textarea>
      <button class="btn btn-primary" id="manual-add" type="button" style="width:100%;margin-top:12px">Add and rank this lead</button>
    </div>
  </div>`}
  ${leads.length ? `<div class="reply-box" style="margin-top:24px">
    <h3>Add a lead by hand</h3>
    <p class="hint" style="margin-bottom:12px">For enquiries that came through another channel.</p>
    <label for="manual-text">Customer message</label>
    <textarea id="manual-text" placeholder="Paste the enquiry here"></textarea>
    <button class="btn btn-ghost" id="manual-add" type="button" style="margin-top:12px">Add and rank</button>
  </div>` : ""}`;

  document.getElementById("refresh-btn").addEventListener("click", viewApp);
  const copyBtn = document.getElementById("copy-link");
  if (copyBtn) copyBtn.addEventListener("click", async () => {
    const input = document.getElementById("customer-link");
    try { await navigator.clipboard.writeText(input.value); toast("Link copied. Share it everywhere you sell."); }
    catch { input.select(); document.execCommand("copy"); toast("Link copied."); }
  });
  const manualBtn = document.getElementById("manual-add");
  if (manualBtn) manualBtn.addEventListener("click", async () => {
    const text = document.getElementById("manual-text").value;
    manualBtn.disabled = true;
    try {
      await api("/api/leads/manual", { method: "POST", body: { text } });
      toast("Lead added and ranked.");
      viewApp();
    } catch (err) { toast(err.message); manualBtn.disabled = false; }
  });
  app.querySelectorAll("[data-lead]").forEach((el) =>
    el.addEventListener("click", () => go(`/lead/${el.dataset.lead}`)));
}

async function viewLead(leadId) {
  if (!state.seller) { go("/login"); return; }
  app.innerHTML = `<p class="lede" style="padding:32px 0">Loading lead...</p>`;
  let data;
  try { data = await api(`/api/leads/${leadId}`); }
  catch (err) { app.innerHTML = `<div class="form-error">${esc(err.message)}</div><a class="back-link" href="/app" data-nav="app">Back to inbox</a>`; return; }
  const { lead, messages } = data;
  const reasons = (lead.reasons || []).map((r) =>
    `<span class="reason"><b>${r.points > 0 ? "+" : ""}${r.points}</b> ${esc(r.label)}</span>`).join("");
  app.innerHTML = `
  <a class="back-link" href="/app" data-nav="app">← Back to inbox</a>
  <div class="app-head">
    <div><h1>${esc(lead.name || "WhatsApp customer")}</h1>
    <p class="sub">${esc(lead.product || "General enquiry")}${lead.budget ? ` · budget ${naira(lead.budget)}` : ""}${lead.location ? ` · ${esc(lead.location)}` : ""} · +${esc(lead.customerPhone)}</p></div>
    <div class="score ${lead.band}" style="min-width:64px">${lead.score}<div style="font-size:12px;text-transform:capitalize">${lead.band}</div></div>
  </div>
  ${reasons ? `<div class="reasons" style="margin-bottom:8px">${reasons}</div>` : ""}
  <div class="thread">
    ${messages.map((m) => `<div class="bubble ${m.direction}">${esc(m.body)}<time>${new Date(m.created_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}</time></div>`).join("")}
  </div>
  <section class="reply-box">
    <h2 style="font-size:24px">Your reply</h2>
    <p class="hint" style="margin-bottom:12px">We prepared this from what the customer wrote. Edit anything, confirm your price, then send. It goes back to them on WhatsApp.</p>
    <label for="reply-text">Message to ${esc(lead.name || "the customer")}</label>
    <textarea id="reply-text" style="min-height:170px">${esc(lead.replyDraft)}</textarea>
    <div id="reply-error"></div>
    <div class="reply-actions">
      <button class="btn btn-wa" id="send-reply" type="button">Send on WhatsApp</button>
      <button class="btn btn-ghost" id="use-followup" type="button">Use follow up message</button>
      <button class="btn btn-ghost" id="mark-done" type="button">${lead.status === "done" ? "Reopen lead" : "Mark done"}</button>
    </div>
  </section>`;

  document.getElementById("use-followup").addEventListener("click", () => {
    document.getElementById("reply-text").value = lead.followUpDraft;
    toast("Follow up message loaded. Edit and send when ready.");
  });
  document.getElementById("mark-done").addEventListener("click", async () => {
    await api(`/api/leads/${lead.id}/status`, { method: "POST", body: { status: lead.status === "done" ? "new" : "done" } });
    go("/app");
  });
  document.getElementById("send-reply").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const errBox = document.getElementById("reply-error");
    btn.disabled = true; btn.textContent = "Sending...";
    try {
      await api(`/api/leads/${lead.id}/reply`, { method: "POST", body: { text: document.getElementById("reply-text").value } });
      toast("Reply sent on WhatsApp. Next buyer is waiting in your inbox.");
      go("/app");
    } catch (err) {
      errBox.innerHTML = `<div class="form-error" role="alert" style="margin-top:14px">${esc(err.message)}</div>`;
      btn.disabled = false; btn.textContent = "Send on WhatsApp";
    }
  });
}

async function render() {
  renderNav();
  const path = location.pathname;
  if (path === "/signup") return authForm("signup");
  if (path === "/login") return authForm("login");
  if (path === "/app") return viewApp();
  const leadMatch = path.match(/^\/lead\/([a-f0-9]+)$/);
  if (leadMatch) return viewLead(leadMatch[1]);
  viewHome();
  if (location.hash === "#how") document.getElementById("how")?.scrollIntoView();
}

(async function init() {
  try { state.config = await api("/api/config"); } catch { state.config = {}; }
  try {
    const me = await api("/api/me");
    state.seller = me.seller; state.csrfToken = me.csrfToken;
  } catch { /* logged out */ }
  render();
})();
