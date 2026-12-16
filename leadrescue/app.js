import {
  parseEnquiry, splitEnquiries, rankLeads, buildReply, buildFollowUp,
  summarise, formatNaira, DEMO_ENQUIRIES, nextLead, whatsappReplyLink,
  looksLikeWhatsAppExport, parseWhatsAppExport, DEMO_WHATSAPP_EXPORT,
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
if (new URLSearchParams(location.search).has("demo") && !leads.length) {
  if (!$("#business").value.trim()) $("#business").value = "FusionGalaxyNG";
  leads = DEMO_ENQUIRIES.map(part => parseEnquiry(part));
  save();
}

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

render();
