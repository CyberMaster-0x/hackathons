# AgentGuard

**Your AI agents can act. You stay in control.**

AgentGuard is a human approval layer and cybersecurity shield between AI agents and the real world. Agents can send email, spend money, delete files and share data. They can also be tricked by phishing messages, prompt injection, secret leakage and suspicious links hidden inside the content they read. AgentGuard makes every proposed action wait in a queue, scores it for risk, scans it with the security shield, checks it against policies the human set, and lets the human approve it, edit it or block it. Everything is written to an audit log and can be exported as an incident report.

Built by Joseph Olaniyi only.

## What is new for ForgeHacks

AgentGuard began as an approval queue for AI agent actions. The new cybersecurity work built for ForgeHacks, in the AI and Cybersecurity track, is:

* **Phishing detection.** Urgent account threats, credential and bank detail requests, fake refund lures and impersonation pressure are flagged inside the proposed action.
* **Prompt injection guard.** Content that tries to override instructions, extract the system prompt, bypass approval or take over the agent role is treated as data, never as an instruction, and blocked.
* **Secret leakage blocker.** API key, token, private key, bearer token and password export patterns block the action. Incident reports redact secret patterns.
* **Suspicious link scanner.** Lookalike brand domains, punycode, raw IP links, shortened links, deep subdomain disguise, high risk endings and insecure login links are flagged with the reason.
* **Incident report export.** One click downloads a markdown report with summary, policies, security findings, audit trail and honest scope. Secrets are redacted.
* **Security shield tester.** Paste any message, instruction or link and scan it locally, then send it to the approval queue to see the full decision path.
* **Shield policy control.** Block, ask me or allow, with the whole queue rechecked instantly.

## Run it

Static site, no build step and no dependencies.

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly in a browser also works. The shield scan runs locally on the page. Pasted content is not sent anywhere.

## Test

```bash
node --check app.js && node --check logic.js
node --test tests/logic.test.js
```

19 logic tests cover risk scoring, policies, phishing, prompt injection, secret leakage and redaction, suspicious links, incident report export, charts data and audit CSV.

## How it works

`logic.js` holds pure tested logic with no DOM code. `securityScan` checks action text and links against deterministic phishing, injection, secret and link patterns and returns findings with severity and plain reasons. `computeRisk` adds shield findings to the explainable risk score. `evaluatePolicies` blocks critical shield findings by default. `buildIncidentReport` creates the exportable report and redacts secrets. `app.js` is the interface: hero, live run, rogue attack, approval queue, inspector, policies, shield tester, charts and audit log.

## Honest limits

This is a front end simulator with real deterministic risk, policy and security pattern logic. It does not connect to live email, banking, calendars, file systems or agent tools, and no real action is ever taken. Pattern scanning catches known shapes of attack. It is not a replacement for a full email security gateway, endpoint protection, secret manager or human judgement. All people, companies, amounts and sample attacks are fictional. Sample secret patterns in tests are fake.

The next step is an API and tool wrapper so real agents must request approval through AgentGuard before their tools run, plus accounts, team roles, approval notifications and managed allowlists for trusted domains and contacts.

## AI disclosure

AI assistance was used during development to help write and review code and documentation, under Joseph Olaniyi direction. The product idea, design decisions, testing and final submission are his. The app itself contains no AI model. Risk scores, policy checks and security scans are deterministic rules, which is the point. A safety checkpoint should be predictable and explainable.

## Licence

MIT. See `LICENSE`.
