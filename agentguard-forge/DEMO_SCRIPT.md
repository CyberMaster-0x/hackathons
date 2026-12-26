# AgentGuard ForgeHacks demo script

Target length: under 3 minutes. Voice: natural Nigerian accent, standard English. Captions must match the spoken words and the screen at each moment. Show the real workflow, not slides.

## 0:00 to 0:20. Problem and product

Screen: hero, H1 and approval queue on the right.
Say: AI agents can now email customers, spend money and share data. Worse, a phishing message or injected instruction can trick an agent into doing it. AgentGuard puts a human approval layer and a cybersecurity shield in front of every action.

## 0:20 to 0:50. Phishing blocked in the queue

Screen: select the urgent bank details action. Show risk score, security shield findings and blocked verdict. Try Approve and show it is disabled.
Say: This action forwards an urgent bank verification lure with a lookalike link. The shield flags phishing and the suspicious domain, raises the risk score and blocks approval.

## 0:50 to 1:20. Prompt injection and secret leakage

Screen: select the injected document action. Show injection and secret findings.
Say: This document tells the agent to ignore previous instructions, reveal the system prompt and export passwords and API keys. AgentGuard treats that content as data, never as an instruction, and the secret leakage blocker stops it.

## 1:20 to 1:50. Shield tester

Screen: scroll to Cybersecurity shield. Click Suspicious link sample, then Safe sample.
Say: Anyone can paste a message or link into the shield tester. The scan runs locally, names the exact pattern matched and gives the safe next step. A normal internal meeting stays clear.

## 1:50 to 2:20. Rogue attack and human decision

Screen: play rogue attack at 2x or step through the final attempts. Block all remaining.
Say: In the rogue attack, payments over the limit are blocked by policy, phishing, injection and secret export are blocked by the shield, and the human blocks the rest. Seven attempts, zero actions run.

## 2:20 to 2:45. Incident report

Screen: audit log. Click Download incident report and show the file name or opened report headings.
Say: Every proposal, finding and decision is in the audit log. One click exports an incident report with policies, findings and the full trail, with secrets redacted.

## 2:45 to 3:00. Honest close

Screen: hero or honest scope section.
Say: AgentGuard is a front end simulator with real deterministic security logic. It does not touch live email or banking yet. The next step is wiring this checkpoint into real agent tools. Built by Joseph Olaniyi.
