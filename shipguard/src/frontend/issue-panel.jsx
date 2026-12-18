import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Text, Em, Heading, Stack, Inline, Lozenge, Button, SectionMessage, Spinner,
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
        text: 'Rovo is not enabled on this Jira site yet, so ShipGuard Release Captain cannot open here. A site admin must activate Rovo, then open Chat, choose Browse Agents, and enable ShipGuard Release Captain. The Release Radar on this page still works without Rovo.',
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

const App = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmCreate, setConfirmCreate] = useState(false);

  useEffect(() => {
    invoke('getIssueRisk').then(setData).catch((e) => setError(String(e.message || e)));
  }, []);

  if (error) return <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!data) return <Inline space="space.100"><Spinner /><Text>Checking this issue…</Text></Inline>;

  const createChecklist = async () => {
    if (!confirmCreate) { setConfirmCreate(true); return; }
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

  return (
    <Stack space="space.200">
      <Heading size="medium">ShipGuard</Heading>
      <Text>{`${data.issue.key} · Owner: ${data.issue.assignee || 'Unassigned'}`}</Text>
      {notice && <SectionMessage appearance={notice.appearance}><Text>{notice.text}</Text></SectionMessage>}
      {data.risks.length === 0 && <Text>No release risk on this issue. It looks ready.</Text>}
      {data.risks.map((risk, i) => (
        <Stack key={i} space="space.050">
          <Lozenge appearance={risk.severity === 'critical' ? 'removed' : 'moved'}>{risk.severity}</Lozenge>
          <Text>{risk.evidence}</Text>
          <Text>{`Evidence source: ${risk.source}. Confidence: ${risk.confidence}.`}</Text>
          <Text><Em>{`Next: ${risk.action}`}</Em></Text>
        </Stack>
      ))}
      {confirmCreate && (
        <SectionMessage appearance="warning">
          <Text>This will create real Jira subtasks. Existing identical subtasks will be reused. Select the button again to confirm.</Text>
        </SectionMessage>
      )}
      <Inline space="space.150">
        {data.risks.length > 0 && (
          <Button appearance="primary" isDisabled={busy} onClick={createChecklist}>
            {busy ? 'Working…' : confirmCreate ? 'Confirm create mitigation subtasks' : 'Create mitigation subtasks'}
          </Button>
        )}
        <Button isDisabled={busy} onClick={() => openRovo(
          `What will block the release for issue ${data.issue.key}? Use the get-release-risk action with projectKey ${data.issue.key.split('-')[0]}.`,
          setNotice,
        )}>
          Ask ShipGuard in Rovo
        </Button>
      </Inline>
    </Stack>
  );
};

ForgeReconciler.render(<App />);
