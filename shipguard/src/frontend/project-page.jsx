import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Text, Strong, Em, Heading, Stack, Inline, Lozenge, Button, SectionMessage, Spinner,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const severityAppearance = { critical: 'removed', high: 'moved', medium: 'inprogress' };

const App = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    invoke('getReleaseRisk')
      .then(setData)
      .catch((e) => setError(String(e.message || e)));
  }, []);

  const createChecklist = async () => {
    setBusy(true);
    try {
      const res = await invoke('createChecklist', { items: data.checklist.slice(0, 10) });
      setNotice(`Created ${res.created.length} mitigation subtasks${res.failed.length ? `, ${res.failed.length} failed` : ''}.`);
    } catch (e) {
      setNotice(`Could not create subtasks: ${e.message || e}`);
    } finally {
      setBusy(false);
    }
  };

  if (error) return <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!data) return <Inline space="space.100"><Spinner /><Text>Checking release risks…</Text></Inline>;

  return (
    <Stack space="space.300">
      <Stack space="space.100">
        <Heading size="large">ShipGuard Release Risk Radar</Heading>
        <Inline space="space.150" alignBlock="center">
          <Heading size="xlarge">{data.verdict}</Heading>
          <Lozenge appearance={data.score >= 80 ? 'success' : data.score >= 55 ? 'moved' : 'removed'}>
            {`${data.score} / 100`}
          </Lozenge>
        </Inline>
        <Text>
          {`${data.counts.open} open issues · ${data.counts.critical} critical risks · ${data.counts.blocked} blocked · ${data.counts.unassigned} unassigned`}
        </Text>
        {notice && <SectionMessage appearance="success"><Text>{notice}</Text></SectionMessage>}
        <Button appearance="primary" isDisabled={busy || data.checklist.length === 0} onClick={createChecklist}>
          {busy ? 'Creating…' : 'Create mitigation checklist as subtasks'}
        </Button>
      </Stack>

      <Stack space="space.150">
        <Heading size="medium">What can block this release</Heading>
        {data.risks.length === 0 && <Text>No release risks found by the current rules.</Text>}
        {data.risks.map((risk, i) => (
          <Stack key={`${risk.issueKey}-${risk.ruleId}-${i}`} space="space.050">
            <Inline space="space.100" alignBlock="center">
              <Lozenge appearance={severityAppearance[risk.severity] || 'default'}>{risk.severity}</Lozenge>
              <Text><Strong>{risk.issueKey}</Strong>{` ${risk.summary} · Owner: ${risk.owner} · ${risk.appliedPoints} pts`}</Text>
            </Inline>
            <Text>{risk.evidence}</Text>
            <Text><Em>{`Next: ${risk.action}`}</Em></Text>
          </Stack>
        ))}
      </Stack>

      <Stack space="space.100">
        <Heading size="medium">Scoring rules your team controls</Heading>
        {data.rules.map((rule) => (
          <Text key={rule.id}>{`${rule.points} pts — ${rule.label}`}</Text>
        ))}
      </Stack>
    </Stack>
  );
};

ForgeReconciler.render(<App />);
