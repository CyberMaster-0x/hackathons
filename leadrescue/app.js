import {
  parseEnquiry, splitEnquiries, rankLeads, buildReply, buildFollowUp,
  summarise, formatNaira, DEMO_ENQUIRIES, nextLead, whatsappReplyLink,
  looksLikeWhatsAppExport, parseWhatsAppExport, DEMO_WHATSAPP_EXPORT,
  ingestLiveMessage, DEMO_LIVE_MESSAGES,
  validateConnectDetails, verifyDemoCode, maskPhone, DEMO_CONNECT_CODE,
} from "./logic.js";

const $ = sel => document.querySelector(sel);
const STORE_KEY = "leadrescue-leads-v1";
const BIZ_KEY = "leadrescue-business-v1";

let leads = load();
let filter = "all";

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(leads)); } catch { /* private mode */ }
}
function business() {
  return { name: $("#business").value.trim() };
}

function feedback(msg) {
  $("#feedback").textContent = msg;
}

async function copyText(text, btn) {
  const original = btn.textContent;
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = "Copied";
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    btn.textContent = "Copied";
  }
  setTimeout(() => { btn.textContent = original; }, 1600);
}

function metaItem(label, value, cls) {
  if (!value) return null;
  const li = document.createElement("li");
  if (cls) li.className = cls;
  const strong = document.createElement("strong");
  strong.textContent = label;
  li.append(strong, document.createTextNode(value));
  return li;
}

function render() {
  const stats = summarise(leads);
  $("#stat-total").textContent = stats.total;
  $("#stat-hot").textContent = stats.hot;
  $("#stat-contacted").textContent = stats.contacted;
  $("#stat-potential").textContent = formatNaira(stats.potential) || "₦0";

  const next = nextLead(leads);
  const replyNextBtn = $("#reply-next");
  replyNextBtn.hidden = !leads.length;
  if (next) {
    const who = next.name || "Unknown buyer";
    replyNextBtn.disabled = false;
    replyNextBtn.textContent = next.phone
      ? `Reply next on WhatsApp: ${who} (${next.score} ${next.band})`
      : `Reply next: copy reply for ${who} (${next.score} ${next.band}, no phone)`;
  } else if (leads.length) {
    replyNextBtn.disabled = true;
    replyNextBtn.textContent = "All buyers contacted. Well done.";
  }

  const list = $("#lead-list");
  list.textContent = "";
  const visible = rankLeads(leads).filter(lead => {
    if (filter === "all") return true;
    if (filter === "contacted") return lead.status === "contacted";
    return lead.band === filter;
  });

  $("#empty").style.display = leads.length ? "none" : "";
  if (leads.length && !visible.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "No leads in this group yet.";
    list.appendChild(p);
  }

  const template = $("#lead-template");
  for (const lead of visible) {
    const node = template.content.firstElementChild.cloneNode(true);
    node.dataset.band = lead.band;
    if (lead.status === "done") node.classList.add("is-done");
    node.querySelector(".stamp-score").textContent = lead.score;
    node.querySelector(".stamp-band").textContent = lead.band;

    const title = [lead.name || "Unknown buyer", lead.product].filter(Boolean).join(" wants ");
    node.querySelector(".lead-title").textContent = lead.product ? title : (lead.name || "Unknown buyer");

    const pill = node.querySelector(".status-pill");
    pill.textContent = lead.status === "new" ? "Not contacted" : lead.status === "contacted" ? "Contacted" : "Done";
    pill.classList.add(lead.status);

    const meta = node.querySelector(".meta");
    [
      metaItem("Budget", formatNaira(lead.budget), "money"),
      metaItem("Location", lead.location),
      metaItem("Phone", lead.phone),
      metaItem("Urgency", lead.urgency),
      lead.source === "live" ? metaItem("Messages", String(lead.messageCount || 1)) : null,
    ].forEach(li => li && meta.appendChild(li));
    if (!meta.children.length) meta.appendChild(metaItem("Details", "Little detail given, ask for budget and location"));

    const reasons = node.querySelector(".reasons ul");
    for (const r of lead.reasons) {
      const li = document.createElement("li");
      const pts = document.createElement("span");
      pts.className = "pts";
      pts.textContent = (r.points > 0 ? "+" : "") + r.points + " ";
      li.append(pts, document.createTextNode(r.label));
      reasons.appendChild(li);
    }

    const reply = buildReply(lead, business());
    node.querySelector(".reply-text").textContent = reply;
    node.querySelector(".original p").textContent = lead.raw;

    node.querySelector(".reply-wa").addEventListener("click", async e => {
      const link = whatsappReplyLink(lead, business());
      if (link) window.open(link, "_blank", "noopener");
      else await copyText(reply, e.currentTarget);
      lead.status = "contacted";
      save(); render();
      feedback(link ? `WhatsApp opened for ${lead.name || "the buyer"} with the reply ready. Marked contacted.` : "No phone number on this lead, so the reply was copied instead. Marked contacted.");
    });
    node.querySelector(".copy-reply").addEventListener("click", e => copyText(reply, e.currentTarget));
    node.querySelector(".copy-follow").addEventListener("click", e => copyText(buildFollowUp(lead, business()), e.currentTarget));

    const contactedBtn = node.querySelector(".toggle-contacted");
    contactedBtn.textContent = lead.status === "contacted" ? "Undo contacted" : "Mark contacted";
    contactedBtn.addEventListener("click", () => {
      lead.status = lead.status === "contacted" ? "new" : "contacted";
      save(); render();
    });

    const doneBtn = node.querySelector(".toggle-done");
    doneBtn.textContent = lead.status === "done" ? "Reopen" : "Done";
    doneBtn.addEventListener("click", () => {
      lead.status = lead.status === "done" ? "new" : "done";
      save(); render();
    });

    node.querySelector(".delete").addEventListener("click", () => {
      leads = leads.filter(l => l.id !== lead.id);
      save(); render();
      feedback("Lead deleted.");
    });

    list.appendChild(node);
  }
}

function rescueImported(buyers, sourceLabel) {
  if (!buyers.length) {
    feedback("No buyers found in that chat. Check your name in the chat is filled in correctly, so your own replies are skipped and buyers remain.");
    return;
  }
  const fresh = buyers.map(b => parseEnquiry(b.text));
  leads = [...fresh, ...leads];
  save(); render();
  const hot = fresh.filter(l => l.band === "hot").length;
  const msgs = buyers.reduce((s, b) => s + b.messageCount, 0);
  feedback(`${sourceLabel}: read ${msgs} buyer messages from ${buyers.length} buyers. ${hot} hot, answer ${hot === 1 ? "that one" : "those"} first.`);
  document.querySelector("#leads").scrollIntoView({ behavior: "smooth", block: "start" });
}

function rescue(text) {
  if (looksLikeWhatsAppExport(text)) {
    rescueImported(parseWhatsAppExport(text, $("#seller").value || $("#business").value), "Chat import");
    return;
  }
  const parts = splitEnquiries(text);
  if (!parts.length) {
    feedback("Paste at least one buyer message first, or try the demo enquiries.");
    return;
  }
  const fresh = parts.map(part => parseEnquiry(part));
  leads = [...fresh, ...leads];
  save(); render();
  const hot = fresh.filter(l => l.band === "hot").length;
  feedback(`Rescued ${fresh.length} lead${fresh.length === 1 ? "" : "s"}. ${hot} hot, answer ${hot === 1 ? "that one" : "those"} first.`);
  document.querySelector("#leads").scrollIntoView({ behavior: "smooth", block: "start" });
}

$("#rescue-btn").addEventListener("click", () => {
  rescue($("#paste").value);
  $("#paste").value = "";
});
$("#import-btn").addEventListener("click", async () => {
  const file = $("#wa-file").files && $("#wa-file").files[0];
  if (!file) { feedback("Choose the WhatsApp export text file first, or tap Try demo chat import."); return; }
  const text = await file.text();
  if (!looksLikeWhatsAppExport(text)) { feedback("That file does not look like a WhatsApp chat export. Export the chat Without media and upload the .txt file inside."); return; }
  rescueImported(parseWhatsAppExport(text, $("#seller").value || $("#business").value), "Chat import");
});
$("#demo-import-btn").addEventListener("click", () => {
  if (!$("#business").value.trim()) $("#business").value = "FusionGalaxyNG";
  if (!$("#seller").value.trim()) $("#seller").value = "FusionGalaxyNG";
  rescueImported(parseWhatsAppExport(DEMO_WHATSAPP_EXPORT, $("#seller").value), "Demo chat import");
});
$("#demo-btn").addEventListener("click", () => {
  if (!$("#business").value.trim()) $("#business").value = "FusionGalaxyNG";
  rescue(DEMO_ENQUIRIES.join("\n\n"));
});
$("#business").addEventListener("input", () => {
  try { localStorage.setItem(BIZ_KEY, $("#business").value); } catch { /* ignore */ }
  render();
});
document.querySelectorAll(".filters button").forEach(btn => {
  btn.addEventListener("click", () => {
    filter = btn.dataset.filter;
    document.querySelectorAll(".filters button").forEach(b => b.classList.toggle("active", b === btn));
    render();
  });
});

try { $("#business").value = localStorage.getItem(BIZ_KEY) || ""; } catch { /* ignore */ }
const DEMO_MODE = new URLSearchParams(location.search).has("demo");

$("#reply-next").addEventListener("click", async e => {
  const lead = nextLead(leads);
  if (!lead) return;
  const link = whatsappReplyLink(lead, business());
  const who = lead.name || "Unknown buyer";
  if (link) {
    window.open(link, "_blank", "noopener");
  } else {
    await copyText(buildReply(lead, business()), e.currentTarget);
  }
  lead.status = "contacted";
  save(); render();
  const upcoming = nextLead(leads);
  feedback(link
    ? `WhatsApp opened for ${who} with the reply ready to send. Marked contacted.${upcoming ? ` Next up: ${upcoming.name || "Unknown buyer"}.` : " That was the last one."}`
    : `${who} left no phone number, so the reply was copied instead. Marked contacted.${upcoming ? ` Next up: ${upcoming.name || "Unknown buyer"}.` : " That was the last one."}`);
});


// Live inbox simulation. In the real product these events arrive from the
// WhatsApp Business API webhook after the seller connects their number once.
// Here they are replayed on a timer and labelled as a simulation.
let simIndex = 0;
let simTimer = null;
let simPaused = false;

function feedEntry(msg, result) {
  $("#feed-empty").style.display = "none";
  const li = document.createElement("li");
  if (result.action === "skipped") li.className = "skipped";
  else if (result.lead) li.className = result.lead.band;
  const head = document.createElement("div");
  head.className = "feed-head";
  const who = document.createElement("span");
  who.textContent = msg.sender;
  const time = document.createElement("span");
  time.className = "feed-time";
  time.textContent = new Date().toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
  head.append(who, time);
  const text = document.createElement("p");
  text.className = "feed-text";
  text.textContent = msg.text;
  const outcome = document.createElement("p");
  outcome.className = "feed-result";
  outcome.textContent = result.action === "skipped"
    ? "Greeting only, ignored until they ask for something"
    : result.action === "added"
      ? `New buyer ranked: ${result.lead.score} ${result.lead.band}`
      : `Same buyer, rank updated: ${result.lead.score} ${result.lead.band}`;
  li.append(head, text, outcome);
  $("#feed").prepend(li);
}

function simStep() {
  if (simPaused) return;
  if (simIndex >= DEMO_LIVE_MESSAGES.length) { stopSimulation(true); return; }
  const msg = DEMO_LIVE_MESSAGES[simIndex++];
  const result = ingestLiveMessage(leads, msg);
  leads = result.leads;
  save(); render();
  feedEntry(msg, result);
  if (simIndex >= DEMO_LIVE_MESSAGES.length) { stopSimulation(true); return; }
  simTimer = setTimeout(simStep, 1500);
}

function startSimulation() {
  if (!$("#business").value.trim()) $("#business").value = "FusionGalaxyNG";
  leads = [];
  simIndex = 0;
  simPaused = false;
  $("#feed").textContent = "";
  save(); render();
  document.querySelector(".connect-card").classList.add("live");
  $("#live-btn").textContent = "Restart live demo";
  $("#live-pause").hidden = false;
  $("#live-pause").textContent = "Pause";
  feedback("Live demo running. Customer messages are arriving on their own, like they would after connecting WhatsApp once.");
  clearTimeout(simTimer);
  simTimer = setTimeout(simStep, 700);
}

function stopSimulation(finished) {
  clearTimeout(simTimer);
  simTimer = null;
  $("#live-pause").hidden = true;
  document.querySelector(".connect-card").classList.remove("live");
  if (finished) {
    const next = nextLead(leads);
    feedback(next
      ? `Simulation done. ${leads.length} buyers ranked, hottest first. Reply next: ${next.name} (${next.score} ${next.band}).`
      : "Simulation done.");
  }
}

$("#live-btn").addEventListener("click", startSimulation);
$("#live-pause").addEventListener("click", e => {
  simPaused = !simPaused;
  e.currentTarget.textContent = simPaused ? "Resume" : "Pause";
  if (simPaused) { clearTimeout(simTimer); feedback("Live demo paused."); }
  else { feedback("Live demo resumed."); simTimer = setTimeout(simStep, 500); }
});

// Connect WhatsApp wizard. Demo connection only: no Meta account is linked
// here. A real connection needs WhatsApp Business API setup plus a webhook
// backend. Finishing the wizard marks the demo connected and starts the
// live inbox simulation, which is what a real connected inbox feels like.
const CONN_KEY = "leadrescue-connection-v1";
let connection = null;
try { connection = JSON.parse(localStorage.getItem(CONN_KEY) || "null"); } catch { connection = null; }
let wizardDetails = null;

function renderConnection() {
  const card = $("#connect-card");
  const connected = Boolean(connection);
  card.classList.toggle("connected", connected);
  $("#connect-state-text").textContent = connected
    ? `Demo connected: ${connection.businessName}, ${maskPhone(connection.whatsappNumber)}`
    : "Not connected yet.";
  $("#connect-card-text").textContent = connected
    ? "Demo connection only, no real WhatsApp account is linked. In the real product, customer messages now arrive here automatically through the WhatsApp Business API."
    : "Connect your WhatsApp Business number once and every new customer message arrives here on its own. This demo walks you through the steps without linking a real account.";
  $("#connect-card-btn").textContent = connected ? "Reconnect WhatsApp" : "Connect WhatsApp";
  $("#settings-connection").textContent = connected
    ? `Demo connected as ${connection.businessName} on ${maskPhone(connection.whatsappNumber)}. No real WhatsApp account is linked. Real connection needs Meta WhatsApp Business API setup and a webhook backend.`
    : "Not connected yet. Connect your business number so customer messages arrive here automatically.";
  $("#settings-connect-btn").textContent = connected ? "Reconnect WhatsApp" : "Connect WhatsApp";
  $("#disconnect-btn").hidden = !connected;
  document.querySelectorAll("[data-open-connect]").forEach(btn => {
    if (btn.id !== "connect-card-btn" && btn.id !== "settings-connect-btn" && connected) {
      btn.firstChild && btn.childNodes.length > 1
        ? btn.childNodes[btn.childNodes.length - 1].textContent = "Connected"
        : btn.textContent = "Connected ✓";
    }
  });
}

function wizardPage(step) {
  document.querySelectorAll("[data-wizard-page]").forEach(page => {
    page.hidden = Number(page.dataset.wizardPage) !== step;
  });
  document.querySelectorAll("[data-step-dot]").forEach(dot => {
    const n = Number(dot.dataset.stepDot);
    dot.classList.toggle("active", n === step);
    dot.classList.toggle("done", n < step);
  });
  const focusTarget = document.querySelector(`[data-wizard-page="${step}"] input, [data-wizard-page="${step}"] button:not([data-wizard-back])`);
  if (focusTarget) setTimeout(() => focusTarget.focus(), 60);
}

function openWizard() {
  $("#wiz-business").value = $("#business").value.trim() || (connection && connection.businessName) || "";
  $("#wiz-number").value = "";
  $("#wiz-code").value = "";
  $("#wiz-business-error").hidden = true;
  $("#wiz-number-error").hidden = true;
  $("#wiz-code-error").hidden = true;
  $("#wiz-demo-code").textContent = DEMO_CONNECT_CODE;
  wizardPage(1);
  const dialog = $("#connect-dialog");
  if (!dialog.open) dialog.showModal();
}

document.querySelectorAll("[data-open-connect]").forEach(btn => btn.addEventListener("click", openWizard));
$("#wizard-close").addEventListener("click", () => $("#connect-dialog").close());
document.querySelectorAll("[data-wizard-back]").forEach(btn => {
  btn.addEventListener("click", () => wizardPage(Number(btn.dataset.wizardBack)));
});

$("#wiz-continue-1").addEventListener("click", () => {
  const result = validateConnectDetails({
    businessName: $("#wiz-business").value,
    whatsappNumber: $("#wiz-number").value,
  });
  $("#wiz-business-error").hidden = !result.errors.businessName;
  $("#wiz-business-error").textContent = result.errors.businessName || "";
  $("#wiz-number-error").hidden = !result.errors.whatsappNumber;
  $("#wiz-number-error").textContent = result.errors.whatsappNumber || "";
  if (!result.ok) return;
  wizardDetails = result;
  $("#business").value = result.businessName;
  $("#settings-business").value = result.businessName;
  try { localStorage.setItem(BIZ_KEY, result.businessName); } catch { /* ignore */ }
  $("#wiz-summary").textContent = `Connecting ${result.businessName} on ${maskPhone(result.whatsappNumber)}. In the real product these four steps link your number through Meta.`;
  wizardPage(2);
  render();
});

$("#wiz-continue-2").addEventListener("click", () => wizardPage(3));

$("#wiz-verify").addEventListener("click", () => {
  if (!verifyDemoCode($("#wiz-code").value)) {
    $("#wiz-code-error").hidden = false;
    $("#wiz-code-error").textContent = `That code does not match. This is a demo, so enter the demo code shown above: ${DEMO_CONNECT_CODE}.`;
    return;
  }
  $("#wiz-code-error").hidden = true;
  connection = {
    businessName: wizardDetails.businessName,
    whatsappNumber: wizardDetails.whatsappNumber,
    demo: true,
    connectedAt: Date.now(),
  };
  try { localStorage.setItem(CONN_KEY, JSON.stringify(connection)); } catch { /* ignore */ }
  $("#wiz-connected-text").textContent = `${connection.businessName} is demo connected on ${maskPhone(connection.whatsappNumber)}. No real WhatsApp account was linked.`;
  renderConnection();
  wizardPage(4);
});

$("#wiz-start-inbox").addEventListener("click", () => {
  $("#connect-dialog").close();
  document.querySelector("#rescue").scrollIntoView({ behavior: "smooth", block: "start" });
  startSimulation();
});

$("#disconnect-btn").addEventListener("click", () => {
  connection = null;
  try { localStorage.removeItem(CONN_KEY); } catch { /* ignore */ }
  renderConnection();
  feedback("Demo disconnected. Tap Connect WhatsApp any time to walk through it again.");
});

// Settings and tab bar
$("#settings-business").value = $("#business").value;
$("#settings-business").addEventListener("input", e => {
  $("#business").value = e.target.value;
  try { localStorage.setItem(BIZ_KEY, e.target.value); } catch { /* ignore */ }
  render();
});
$("#business").addEventListener("input", e => { $("#settings-business").value = e.target.value; });
$("#clear-leads-btn").addEventListener("click", () => {
  leads = [];
  save(); render();
  feedback("All leads cleared from this device.");
});
$("#tab-reply-next").addEventListener("click", () => {
  document.querySelector("#leads").scrollIntoView({ behavior: "smooth", block: "start" });
  const btn = $("#reply-next");
  if (!btn.hidden && !btn.disabled) setTimeout(() => btn.focus(), 450);
  else feedback(leads.length ? "All buyers contacted. Well done." : "No buyers yet. Tap Connect WhatsApp to start your inbox.");
});

renderConnection();
render();
if (new URLSearchParams(location.search).has("connect")) openWizard();
else if (DEMO_MODE) startSimulation();
