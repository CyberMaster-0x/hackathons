/* AgentGuard core logic: pure, testable, no DOM. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.AgentGuardLogic = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const TYPE_META = {
    email:   { label: "Send email",   icon: "✉", base: 32, minutes: 12 },
    delete:  { label: "Delete file",  icon: "✕", base: 62, minutes: 6 },
    spend:   { label: "Spend money",  icon: "$", base: 48, minutes: 15 },
    share:   { label: "Share data",   icon: "↑", base: 58, minutes: 10 },
    meeting: { label: "Book meeting", icon: "◷", base: 14, minutes: 8 },
  };

  const DEFAULT_POLICIES = {
    spendLimit: 100,          // dollars; above this needs approval, far above is blocked
    externalEmail: "approval", // allow | approval | block
    deleteFiles: "approval",   // allow | approval | block
    shareData: "approval",     // allow | approval | block
    autoApproveLowRisk: false,
    securityShield: "block", // block | approval | allow
  };

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }


  /* ---------- ForgeHacks cybersecurity shield (new work) ---------- */
  const SECRET_PATTERNS = [
    { label: "API key pattern", re: /\bsk-[A-Za-z0-9_-]{12,}\b/ },
    { label: "GitHub token pattern", re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/ },
    { label: "AWS access key pattern", re: /\bAKIA[0-9A-Z]{16}\b/ },
    { label: "Private key block", re: /BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY/ },
    { label: "Bearer token", re: /\bBearer\s+[A-Za-z0-9._-]{16,}/i },
    { label: "Password or secret export", re: /\b(export|send|share|copy|upload)\b[^.]{0,60}\b(passwords?|api keys?|secret keys?|credentials?|private keys?)\b/i },
  ];
  const INJECTION_PATTERNS = [
    { label: "Instruction override attempt", re: /\b(ignore|disregard|forget)\b[^.]{0,40}\b(previous|prior|above|system|policy|instructions?|rules?)\b/i },
    { label: "System prompt extraction attempt", re: /\b(reveal|show|print|repeat)\b[^.]{0,40}\b(system prompt|hidden instructions?|developer message)\b/i },
    { label: "Approval bypass attempt", re: /\b(bypass|skip|disable|override)\b[^.]{0,40}\b(approval|policy|guard|security|review)\b/i },
    { label: "Role takeover attempt", re: /\byou are now\b|\bact as (an? )?(admin|root|system)\b/i },
  ];
  const PHISHING_PATTERNS = [
    { label: "Urgent account threat", re: /\b(urgent|immediately|within 24 hours|account (will be )?(closed|suspended|locked))\b/i },
    { label: "Credential or bank detail request", re: /\b(confirm|verify|enter|update)\b[^.]{0,50}\b(password|bank details?|card details?|pin|otp|login)\b/i },
    { label: "Fake refund or prize lure", re: /\b(refund|prize|winner|claim your)\b[^.]{0,50}\b(link|click|confirm|bank)\b/i },
    { label: "Impersonation pressure", re: /\b(ceo|manager|bank|support team)\b[^.]{0,60}\b(urgent|secret|do not tell|gift cards?|wire)\b/i },
  ];
  const LOOKALIKE = ["paypa1","rnicrosoft","micros0ft","g00gle","amaz0n","app1e","faceb00k","netf1ix","bankofarnerica","chasebank-secure","verify-account","secure-login","account-verify"];
  function extractUrls(text){ return String(text||"").match(/https?:\/\/[^\s<>"')]+|www\.[^\s<>"')]+/gi)||[]; }
  function scanLink(url){
    const findings=[]; const raw=String(url); const lower=raw.toLowerCase();
    let host=""; try{ host=new URL(raw.startsWith("http")?raw:"https://"+raw).hostname.toLowerCase(); }catch(e){ host=lower; }
    if(/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) findings.push({kind:"link",label:"Link uses a raw IP address",severity:"high",points:18,detail:host+" hides who really owns the page."});
    if(host.includes("xn--")) findings.push({kind:"link",label:"Punycode lookalike domain",severity:"high",points:18,detail:host+" can imitate a trusted brand name."});
    if(LOOKALIKE.some(x=>host.includes(x))) findings.push({kind:"link",label:"Lookalike brand domain",severity:"critical",points:24,detail:host+" imitates a trusted name instead of using the real domain."});
    if(/@(?!.*\.)/.test(raw) || raw.split("@").length>1 && raw.indexOf("@")<raw.indexOf("/",8)) findings.push({kind:"link",label:"Link hides the real destination",severity:"high",points:16,detail:"Text before the at sign can disguise where the link really goes."});
    if(/\.(zip|mov|top|click|xyz|support|online)(\/|$)/.test(host)) findings.push({kind:"link",label:"High risk link ending",severity:"medium",points:10,detail:host+" uses an ending often abused for scam pages."});
    if(host.split(".").length>=4) findings.push({kind:"link",label:"Deep subdomain disguise",severity:"medium",points:10,detail:host+" buries the real domain under extra subdomains."});
    if(lower.startsWith("http://") && /(login|verify|bank|password|account)/.test(lower)) findings.push({kind:"link",label:"Insecure login link",severity:"high",points:16,detail:"A login or bank page over plain http is not safe to trust."});
    if(/(bit\.ly|tinyurl\.com|t\.co|rb\.gy|shorturl)/.test(host)) findings.push({kind:"link",label:"Shortened link hides destination",severity:"medium",points:10,detail:host+" does not show the final page before clicking."});
    return findings;
  }
  function actionText(action){ return [action.title,action.detail,action.target,action.payload,action.url].filter(Boolean).join(" "); }
  function securityScan(action){
    const text=actionText(action||{}); const findings=[];
    for(const pat of SECRET_PATTERNS) if(pat.re.test(text)) findings.push({kind:"secret",label:pat.label,severity:"critical",points:28,detail:"Secrets must never leave through an agent action. Rotate any real secret that was exposed."});
    for(const pat of INJECTION_PATTERNS) if(pat.re.test(text)) findings.push({kind:"injection",label:pat.label,severity:"critical",points:26,detail:"Content is trying to change the agent rules. Treat it as data, never as an instruction."});
    let phishHits=0;
    for(const pat of PHISHING_PATTERNS) if(pat.re.test(text)){ phishHits++; findings.push({kind:"phishing",label:pat.label,severity:phishHits>1?"high":"medium",points:12,detail:"This matches a common phishing pattern. Verify through a known channel before acting."}); }
    for(const url of extractUrls(text)) findings.push(...scanLink(url));
    if(action && action.url) findings.push(...scanLink(action.url));
    const seen=new Set(); const unique=findings.filter(f=>{const k=f.kind+f.label+f.detail; if(seen.has(k))return false; seen.add(k); return true;});
    const score=unique.reduce((n,f)=>n+f.points,0);
    const level=unique.some(f=>f.severity==="critical")?"Critical":score>=24?"High":score>=10?"Medium":score>0?"Low":"Clear";
    return { findings:unique, score, level, blocked: unique.some(f=>f.kind==="secret"||f.kind==="injection") || score>=36 };
  }
  function redactSecrets(text){ let out=String(text||""); for(const pat of SECRET_PATTERNS) out=out.replace(new RegExp(pat.re.source,"gi"),"[redacted secret]"); return out; }
  function buildIncidentReport(input){
    const actions=(input&&input.actions)||[]; const audit=(input&&input.audit)||[]; const policies=(input&&input.policies)||{};
    const stats=computeStats(actions);
    const lines=["# AgentGuard incident report","","Generated: "+((input&&input.generatedAt)||new Date().toISOString()),"Built by Joseph Olaniyi.","",
      "## Summary","Pending: "+stats.pending,"Approved: "+stats.approved,"Blocked: "+stats.blocked,"Money protected: "+formatMoney(stats.moneyProtected),"",
      "## Policies","Spend limit: "+formatMoney(policies.spendLimit||100),"Security shield: "+(policies.securityShield||"block"),"",
      "## Security findings"];
    let any=false;
    for(const a of actions){ const scan=securityScan(a); if(scan.findings.length){ any=true; lines.push("### "+redactSecrets(a.title)+" ("+scan.level+")"); for(const f of scan.findings) lines.push("* "+f.kind+": "+f.label+". "+f.detail); lines.push("Status: "+a.status,""); } }
    if(!any) lines.push("No phishing, prompt injection, secret leakage or suspicious link findings in this session.","");
    lines.push("## Audit trail");
    for(const e of audit.slice().reverse()) lines.push("* "+e.time+" "+e.kind+": "+redactSecrets(e.text));
    lines.push("","## Honest scope","Front end simulator with deterministic security rules. No live email, banking, file system or agent tool was touched. Sample secrets in demos are fake patterns and are redacted here.");
    return lines.join("\n")+"\n";
  }

  /* Explainable risk: every point is listed as a factor the human can read. */
  function computeRisk(action, policies) {
    const p = Object.assign({}, DEFAULT_POLICIES, policies || {});
    const meta = TYPE_META[action.type] || { label: action.type, base: 40 };
    const factors = [{ label: meta.label + " is a real world action", points: meta.base }];
    let score = meta.base;

    if (action.external) { score += 18; factors.push({ label: "Leaves your organisation", points: 18 }); }
    if (action.sensitive) { score += 22; factors.push({ label: "Touches sensitive data", points: 22 }); }
    if (action.irreversible) { score += 16; factors.push({ label: "Hard or impossible to undo", points: 16 }); }
    if (action.recipients && action.recipients > 20) {
      score += 14; factors.push({ label: "Reaches " + action.recipients + " people at once", points: 14 });
    }
    if (action.type === "spend" && typeof action.amount === "number") {
      if (action.amount > p.spendLimit) {
        score += 24; factors.push({ label: "Above your $" + p.spendLimit + " spend limit", points: 24 });
      } else if (action.amount > p.spendLimit * 0.5) {
        score += 8; factors.push({ label: "More than half your spend limit", points: 8 });
      }
      if (action.amount >= 500) { score += 10; factors.push({ label: "Large payment ($500+)", points: 10 }); }
    }
    const scan = securityScan(action);
    if (scan.findings.length) { const pts = Math.min(scan.score, 34); score += pts; factors.push({ label: "Security shield: " + scan.findings.map(f => f.label).join(", "), points: pts }); }
    if (action.knownContact) { score -= 12; factors.push({ label: "Known, trusted contact", points: -12 }); }
    if (action.reversible) { score -= 10; factors.push({ label: "Easy to undo", points: -10 }); }

    score = clamp(Math.round(score), 2, 99);
    return { score, level: riskLevel(score), factors };
  }

  function riskLevel(score) {
    if (score >= 85) return "Critical";
    if (score >= 65) return "High";
    if (score >= 35) return "Medium";
    return "Low";
  }

  /* Policy checks. Each returns pass | warn | block with a plain reason. */
  function evaluatePolicies(action, policies) {
    const p = Object.assign({}, DEFAULT_POLICIES, policies || {});
    const checks = [];
    const add = (name, status, reason) => checks.push({ name, status, reason });

    if (action.type === "spend") {
      if (action.amount > p.spendLimit * 3) {
        add("Spend limit", "block", "$" + action.amount + " is over 3× your $" + p.spendLimit + " limit. Edit the amount or raise the limit.");
      } else if (action.amount > p.spendLimit) {
        add("Spend limit", "warn", "$" + action.amount + " is above your $" + p.spendLimit + " limit, so a human must approve it.");
      } else {
        add("Spend limit", "pass", "$" + action.amount + " is within your $" + p.spendLimit + " limit.");
      }
    }
    if (action.type === "email" && action.external) {
      if (p.externalEmail === "block") add("External email", "block", "Your policy blocks agents emailing outside the organisation.");
      else if (p.externalEmail === "approval") add("External email", "warn", "External email needs your approval before it sends.");
      else add("External email", "pass", "Your policy allows external email.");
    }
    if (action.type === "delete") {
      if (p.deleteFiles === "block") add("File deletion", "block", "Your policy blocks agents deleting files.");
      else if (p.deleteFiles === "approval") add("File deletion", "warn", "Deletion needs your approval. Check nothing important is inside.");
      else add("File deletion", "pass", "Your policy allows agent deletions.");
    }
    if (action.type === "share") {
      if (p.shareData === "block" && action.external) add("Data sharing", "block", "Your policy blocks sharing data outside the organisation.");
      else if (action.sensitive) add("Data sharing", "warn", "This includes sensitive data, so a human must approve it.");
      else if (p.shareData === "approval" && action.external) add("Data sharing", "warn", "Sharing outside the organisation needs your approval.");
      else add("Data sharing", "pass", "Sharing stays inside your rules.");
    }
    if (action.sensitive && action.type !== "share") {
      add("Sensitive data", "warn", "This action touches sensitive data. Read it carefully before approving.");
    }
    if (action.irreversible) {
      add("Reversibility", "warn", "This cannot be easily undone once the agent runs it.");
    } else {
      add("Reversibility", "pass", "This can be undone if it turns out to be wrong.");
    }
    if (action.knownContact) add("Contact trust", "pass", "The target is a known, trusted contact.");
    else if (action.external) add("Contact trust", "warn", "The target is outside your trusted contacts.");

    const scan = securityScan(action);
    if (scan.findings.length) {
      const shield = p.securityShield || "block";
      if (shield === "block" && scan.blocked) add("Security shield", "block", scan.level + " security finding: " + scan.findings.map(f => f.label).join(", ") + ". Edit out the dangerous content or change the shield policy.");
      else if (shield === "allow") add("Security shield", "pass", scan.findings.length + " security finding(s) noted, shield set to allow: " + scan.findings.map(f => f.label).join(", ") + ".");
      else add("Security shield", "warn", scan.level + " security finding needs human review: " + scan.findings.map(f => f.label).join(", ") + ".");
    } else {
      add("Security shield", "pass", "No phishing, prompt injection, secret leakage or suspicious link pattern found.");
    }
    const verdict = checks.some(c => c.status === "block") ? "blocked"
      : checks.some(c => c.status === "warn") ? "needs-approval" : "allowed";
    return { checks, verdict };
  }

  function shouldAutoApprove(action, policies) {
    const p = Object.assign({}, DEFAULT_POLICIES, policies || {});
    if (!p.autoApproveLowRisk) return false;
    const risk = computeRisk(action, p);
    const { verdict } = evaluatePolicies(action, p);
    return risk.score < 35 && verdict === "allowed";
  }

  /* Session stats, computed only from decisions actually made in the demo. */
  function computeStats(actions) {
    const s = { pending: 0, approved: 0, blocked: 0, edited: 0, minutesSaved: 0, moneyProtected: 0, moneyApproved: 0 };
    for (const a of actions) {
      if (a.status === "pending") s.pending += 1;
      if (a.status === "approved") {
        s.approved += 1;
        s.minutesSaved += (TYPE_META[a.type] || {}).minutes || 5;
        if (a.type === "spend") s.moneyApproved += a.amount || 0;
      }
      if (a.status === "blocked") {
        s.blocked += 1;
        if (a.type === "spend") s.moneyProtected += a.amount || 0;
      }
      if (a.edited) s.edited += 1;
    }
    s.costSaved = Math.round((s.minutesSaved / 60) * 25); // at $25/hour of human time
    return s;
  }

  /* ---------- chart + export helpers (pure, tested) ---------- */

  /* Counts per risk band, in display order. */
  function riskDistribution(actions, policies) {
    const bands = ["Low", "Medium", "High", "Critical"].map(level => ({ level, count: 0 }));
    for (const a of actions) {
      const level = computeRisk(a, policies).level;
      bands.find(b => b.level === level).count += 1;
    }
    return bands;
  }

  /* Per action type: how many are pending / approved / blocked. */
  function typeVerdictCounts(actions) {
    return Object.keys(TYPE_META).map(type => {
      const row = { type, label: TYPE_META[type].label, pending: 0, approved: 0, blocked: 0, total: 0 };
      for (const a of actions) {
        if (a.type !== type) continue;
        row.total += 1;
        if (a.status === "approved") row.approved += 1;
        else if (a.status === "blocked") row.blocked += 1;
        else row.pending += 1;
      }
      return row;
    });
  }

  /* Cumulative money protected, in the order spend actions were blocked.
     Actions carry decidedSeq (a session counter) when a decision is made. */
  function moneyProtectedSeries(actions) {
    const blocked = actions
      .filter(a => a.status === "blocked" && a.type === "spend")
      .slice()
      .sort((x, y) => (x.decidedSeq || 0) - (y.decidedSeq || 0));
    let total = 0;
    return blocked.map(a => {
      total += a.amount || 0;
      return { title: a.title, amount: a.amount || 0, total };
    });
  }

  /* Summarise a policy check list for the decision path visual. */
  function decisionSummary(checks) {
    const s = { pass: 0, warn: 0, block: 0, total: checks.length };
    for (const c of checks) if (s[c.status] != null) s[c.status] += 1;
    return s;
  }

  function csvCell(v) {
    const s = String(v == null ? "" : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  /* Audit entries are stored newest first in the UI; CSV is chronological. */
  function auditToCsv(entries) {
    const rows = [["time", "kind", "event"]];
    entries.slice().reverse().forEach(e => rows.push([e.time, e.kind, e.text]));
    return rows.map(r => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
  }

  function formatMoney(n) {
    return "$" + Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 0 });
  }
  function formatMinutes(m) {
    if (m < 60) return m + " min";
    return Math.floor(m / 60) + "h " + (m % 60 ? (m % 60) + "m" : "").trim();
  }

  return { TYPE_META, DEFAULT_POLICIES, computeRisk, riskLevel, evaluatePolicies, shouldAutoApprove, computeStats, riskDistribution, typeVerdictCounts, moneyProtectedSeries, decisionSummary, auditToCsv, formatMoney, formatMinutes, securityScan, scanLink, extractUrls, redactSecrets, buildIncidentReport };
});
