# ForgeHacks submission draft. Do not submit without Master approval.

Project: AgentGuard
Tagline: Your AI agents can act. You stay in control.
Track: AI and Cybersecurity
Deadline: 27 December 2026, 6:00pm Lagos

## Problem

AI agents are starting to email customers, spend money, delete files and share data. That speed is useful, but it creates two dangers. An agent can make a confident mistake, and an attacker can trick an agent with phishing content, prompt injection, a lookalike link or a request to export secrets. Most teams have no checkpoint between the agent deciding and the action running.

## Solution

AgentGuard is a human approval layer and cybersecurity shield for AI agents. Every proposed action waits in a queue. It receives an explainable risk score, a security shield scan and policy checks. The human can approve it, edit it down or block it. Critical security findings block approval until the dangerous content is removed.

## What was added for ForgeHacks

AgentGuard began as an approval queue. The new work for ForgeHacks is the cybersecurity shield: phishing detection, prompt injection guard, secret leakage blocker, suspicious link scanner, shield tester for pasted content, shield policy control and incident report export with secret redaction. The rogue attack now includes phishing, injection and secret export attempts.

## How AI is used

The product protects AI agents. The checkpoint itself uses deterministic rules on purpose, so every score, finding and block can be explained and tested. AI assistance was used in development under Joseph Olaniyi direction and is disclosed in the repository.

## Testing

19 logic tests pass, covering risk, policies, phishing, injection, secret redaction, suspicious links, incident report, charts data and audit CSV. The interface was checked on desktop and mobile widths.

## Honest limits

Front end simulator with real deterministic logic. No live email, banking, file system or agent tool is connected and no real action runs. Pattern scanning is one layer of defence, not a full security gateway. Sample attacks and amounts are fictional.

Built by Joseph Olaniyi only.
