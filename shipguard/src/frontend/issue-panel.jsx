import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Text, Strong, Em, Heading, Stack, Inline, Lozenge, Badge, Button, SectionMessage,
  Spinner, Box, xcss, EmptyState,
} from '@forge/react';
import { invoke, rovo } from '@forge/bridge';

// Reachable entry point for the Rovo agent. Without this, users had to find
// Chat > Browse Agents > Enable on their own, and on sites where Rovo is
// not activated the agent silently never appears. isEnabled lets us say
// exactly that instead of looking broken.
const openRovo = async (prompt, setNotice) => {
  try {
    if (!(await rovo.isEnabled())) {
      setNotice({
        appearance: 'warning',
        text: 'Rovo is not enabled on this Jira site yet, so ShipGuard Release Captain cannot open here. A site admin must activate Rovo, then open Chat, choose Browse Agents, and enable ShipGuard Release Captain. This panel still works without Rovo.',
      });
      return;
    }
    await rovo.open({
      type: 'forge',
      agentName: 'ShipGuard Release Captain',
      agentKey: 'shipguard-agent',
      prompt,
    });
  } catch (e) {
    setNotice({
      appearance: 'error',
      text: `Could not open Rovo: ${e.message || e}. If Rovo was just activated, enable ShipGuard Release Captain under Chat, Browse Agents, then try again.`,
    });
  }
};

const cardStyle = xcss({
  backgroundColor: 'color.background.neutral.subtle',
  borderColor: 'color.border',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderRadius: 'radius.medium',
  padding: 'space.200',
});

const App = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmCreate, setConfirmCreate] = useState(false);
  const [confirmPost, setConfirmPost] = useState(false);

  const load = () => {
    setBusy(true);
    invoke('getIssueRisk')
      .then(setData)
      .catch((e) => setError(String(e.message || e)))
      .finally(() => setBusy(false));
  };
  useEffect(load, []);

  if (error && !data) return <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!data) return <Inline space="space.100" alignBlock="center"><Spinner /><Text>Checking this issue against the release rules…</Text></Inline>;

  const createChecklist = async () => {
    if (!confirmCreate) { setConfirmCreate(true); setConfirmPost(false); return; }
    setBusy(true); setConfirmCreate(false);
    try {
      const res = await invoke('createChecklist', { items: data.checklist });
      const parts = [];
      if (res.created.length) parts.push(`Created: ${res.created.map((c) => c.key).join(', ')}`);
      if (res.existing.length) parts.push(`Already existed: ${res.existing.map((c) => c.key).join(', ')}`);
      if (res.failed.length) parts.push(`Failed: ${res.failed.map((f) => `${f.parent} (${f.error})`).join('; ')}`);
      setNotice({
        appearance: res.failed.length ? 'warning' : 'success',
        text: parts.join('. ') || 'No mitigation subtasks were needed.',
      });
    } catch (e) {
      setNotice({ appearance: 'error', text: `Could not create subtasks: ${e.message || e}` });
    } finally { setBusy(false); }
  };

  const postSummary = async () => {
    if (!confirmPost) { setConfirmPost(true); setConfirmCreate(false); return; }
    setBusy(true); setConfirmPost(false);
    try {
      const res = await invoke('postSummary', {
        projectKey: data.issue.key.split('-')[0],
        issueKey: data.issue.key,
      });
      setNotice({
        appearance: 'success',
        text: `Release risk summary posted to ${res.postedTo}. Verdict ${res.verdict}, ${res.score} out of 100.`,
      });
    } catch (e) {
      setNotice({ appearance: 'error', text: `Could not post summary: ${e.message || e}` });
    } finally { setBusy(false); }
  };

  const deduction = data.deduction ?? data.risks.reduce((sum, r) => sum + r.points, 0);

  return (
    <Stack space="space.200">
      <Stack space="space.100">
        <Heading size="medium">ShipGuard</Heading>
        <Text>{`${data.issue.key} · Owner: ${data.issue.assignee || 'Unassigned'}`}</Text>
        <Inline space="space.150" alignBlock="center" shouldWrap>
          <Badge appearance={deduction === 0 ? 'success' : 'danger'} max={false}>
            {deduction === 0 ? '0 pts' : `${deduction} pts`}
          </Badge>
          <Text>
            {deduction === 0
              ? 'No release deduction from this issue.'
              : `This issue deducts ${Math.abs(deduction)} points from the release score.`}
          </Text>
        </Inline>
      </Stack>

      {notice && <SectionMessage appearance={notice.appearance}><Text>{notice.text}</Text></SectionMessage>}
      {error && <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>}

      {data.risks.length === 0 && (
        <EmptyState
          header="No release risk on this issue"
          description="It looks ready under the current rules. ShipGuard would report missing evidence here, never hide it."
        />
      )}
      {data.risks.map((risk, i) => (
        <Box key={`${risk.ruleId}-${i}`} xcss={cardStyle}>
          <Stack space="space.100">
            <Inline space="space.100" alignBlock="center" shouldWrap>
              <Lozenge appearance={risk.severity === 'critical' ? 'removed' : risk.severity === 'high' ? 'moved' : 'inprogress'}>
                {risk.severity}
              </Lozenge>
              <Lozenge appearance="default">{`${risk.points} pts`}</Lozenge>
              <Text><Strong>Why ShipGuard flagged it</Strong></Text>
            </Inline>
            <Text>{risk.evidence}</Text>
            <Text>{`Evidence source: ${risk.source}. Confidence: ${risk.confidence}. Owner: ${risk.owner}.`}</Text>
            <Text><Em>{`Next: ${risk.action}`}</Em></Text>
          </Stack>
        </Box>
      ))}

      {confirmCreate && (
        <SectionMessage appearance="warning">
          <Text>This will create real Jira subtasks. Existing identical subtasks will be reused, not duplicated. Select the button again to confirm.</Text>
        </SectionMessage>
      )}
      {confirmPost && (
        <SectionMessage appearance="warning">
          <Text>{`This will post the full release verdict and top risks as a comment on ${data.issue.key}. Select the button again to confirm.`}</Text>
        </SectionMessage>
      )}
      <Inline space="space.150" shouldWrap>
        {data.risks.length > 0 && (
          <Button appearance="primary" isDisabled={busy} onClick={createChecklist}>
            {busy ? 'Working…' : confirmCreate ? 'Confirm create mitigation subtasks' : 'Create mitigation subtasks'}
          </Button>
        )}
        <Button isDisabled={busy} onClick={postSummary}>
          {confirmPost ? 'Confirm post risk summary' : 'Post risk summary'}
        </Button>
        <Button isDisabled={busy} onClick={() => openRovo(
          `What will block the release for issue ${data.issue.key}? Use the get-release-risk action with projectKey ${data.issue.key.split('-')[0]}.`,
          setNotice,
        )}>
          Ask ShipGuard in Rovo
        </Button>
        <Button isDisabled={busy} onClick={load}>Refresh</Button>
      </Inline>
    </Stack>
  );
};

ForgeReconciler.render(<App />);
