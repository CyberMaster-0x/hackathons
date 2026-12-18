import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Text, Em, Heading, Stack, Inline, Lozenge, Button, SectionMessage, Spinner,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const App = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    invoke('getIssueRisk')
      .then(setData)
      .catch((e) => setError(String(e.message || e)));
  }, []);

  if (error) return <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!data) return <Inline space="space.100"><Spinner /><Text>Checking this issue…</Text></Inline>;

  const createChecklist = async () => {
    const items = data.risks.map((r) => ({ issueKey: r.issueKey, title: r.action }));
    const res = await invoke('createChecklist', { items });
    setNotice(`Created ${res.created.length} subtasks${res.failed.length ? `, ${res.failed.length} failed` : ''}.`);
  };

  return (
    <Stack space="space.200">
      <Heading size="medium">ShipGuard</Heading>
      {notice && <SectionMessage appearance="success"><Text>{notice}</Text></SectionMessage>}
      {data.risks.length === 0 && <Text>No release risk on this issue. It looks ready.</Text>}
      {data.risks.map((risk, i) => (
        <Stack key={i} space="space.050">
          <Lozenge appearance={risk.severity === 'critical' ? 'removed' : 'moved'}>{risk.severity}</Lozenge>
          <Text>{risk.evidence}</Text>
          <Text><Em>{`Next: ${risk.action}`}</Em></Text>
        </Stack>
      ))}
      {data.risks.length > 0 && (
        <Button appearance="primary" onClick={createChecklist}>Create mitigation subtasks</Button>
      )}
    </Stack>
  );
};

ForgeReconciler.render(<App />);
