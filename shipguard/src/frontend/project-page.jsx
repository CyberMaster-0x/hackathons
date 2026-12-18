import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Text, Strong, Em, Heading, Stack, Inline, Lozenge, Button, SectionMessage,
  Spinner, Select, Checkbox, Textfield, ProgressBar,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const severityAppearance = { critical: 'removed', high: 'moved', medium: 'inprogress' };

const App = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [fixVersion, setFixVersion] = useState(null);
  const [disabled, setDisabled] = useState([]);
  const [points, setPoints] = useState({});
  const [confirmCreate, setConfirmCreate] = useState(false);

  const load = useCallback(async (version, ruleConfig) => {
    setBusy(true); setError(null);
    try {
      const result = await invoke('getReleaseRisk', {
        fixVersion: version || undefined,
        ruleConfig: ruleConfig || { disabled, points },
      });
      setData(result);
    } catch (e) {
      setError(String(e.message || e));
    } finally { setBusy(false); }
  }, [disabled, points]);

  useEffect(() => { load(null, { disabled: [], points: {} }); }, []);

  const createChecklist = async () => {
    if (!confirmCreate) { setConfirmCreate(true); return; }
    setBusy(true); setConfirmCreate(false);
    try {
      const res = await invoke('createChecklist', { items: data.checklist.slice(0, 10) });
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

  if (error && !data) return <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!data) return <Inline space="space.100"><Spinner /><Text>Checking release risks…</Text></Inline>;

  const versionOptions = [
    { label: 'All open work and recent done work', value: '' },
    ...(data.versions || []).map((v) => ({
      label: `${v.name}${v.released ? ' (released)' : ''}`, value: v.name,
    })),
  ];

  return (
    <Stack space="space.300">
      <Stack space="space.150">
        <Heading size="large">ShipGuard Release Risk Radar</Heading>
        <Text>Evidence first release checks. Every deduction names the issue, owner, source, and next action.</Text>
        <Select
          options={versionOptions}
          value={versionOptions.find((o) => o.value === (fixVersion || ''))}
          placeholder="Choose release scope"
          onChange={(option) => {
            const version = option?.value || null;
            setFixVersion(version); setConfirmCreate(false);
            load(version, { disabled, points });
          }}
        />
        <Text><Strong>Scope:</Strong>{` ${data.scope}`}</Text>
        <Inline space="space.150" alignBlock="center">
          <Heading size="xlarge">{data.verdict}</Heading>
          <Lozenge appearance={data.score >= 80 ? 'success' : data.score >= 55 ? 'moved' : 'removed'}>
            {`${data.score} / 100`}
          </Lozenge>
        </Inline>
        <ProgressBar value={data.score / 100} ariaLabel="ShipGuard release score" />
        <Text>{`${data.counts.open} open issues · ${data.counts.critical} critical risks · ${data.counts.blocked} blocked · ${data.counts.unassigned} unassigned`}</Text>
        {error && <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>}
        {notice && <SectionMessage appearance={notice.appearance}><Text>{notice.text}</Text></SectionMessage>}
        {confirmCreate && (
          <SectionMessage appearance="warning">
            <Text>{`This will create up to ${Math.min(10, data.checklist.length)} real Jira subtasks. Existing identical subtasks will be reused, not duplicated. Select the button again to confirm.`}</Text>
          </SectionMessage>
        )}
        <Button appearance="primary" isDisabled={busy || data.checklist.length === 0} onClick={createChecklist}>
          {busy ? 'Working…' : confirmCreate ? 'Confirm create mitigation subtasks' : 'Create mitigation checklist as subtasks'}
        </Button>
      </Stack>

      <Stack space="space.150">
        <Heading size="medium">Score breakdown</Heading>
        {data.breakdown.length === 0 && <Text>No deductions. This scope looks ready under the current rules.</Text>}
        {data.breakdown.map((item) => (
          <Inline key={item.id} space="space.100" alignBlock="center">
            <Lozenge appearance={item.appliedPoints < 0 ? 'moved' : 'default'}>{`${item.appliedPoints} pts`}</Lozenge>
            <Text>{`${item.label} · ${item.count} issue${item.count === 1 ? '' : 's'}`}</Text>
          </Inline>
        ))}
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
            <Text>{`Evidence source: ${risk.source}. Confidence: ${risk.confidence}.`}</Text>
            <Text><Em>{`Next: ${risk.action}`}</Em></Text>
          </Stack>
        ))}
      </Stack>

      <Stack space="space.150">
        <Heading size="medium">Scoring rules for this check</Heading>
        <Text>Turn rules off or change points, then rerun. Points must be between -30 and 0. The backend validates every change.</Text>
        {data.rules.map((rule) => (
          <Inline key={rule.id} space="space.100" alignBlock="center">
            <Checkbox
              label={rule.label}
              isChecked={!disabled.includes(rule.id)}
              onChange={(event) => {
                const checked = event?.target?.checked;
                setDisabled((current) => checked
                  ? current.filter((id) => id !== rule.id)
                  : [...new Set([...current, rule.id])]);
              }}
            />
            <Textfield
              type="number" min={-30} max={0} width="small"
              value={String(points[rule.id] ?? rule.points)}
              onChange={(event) => setPoints((current) => ({
                ...current, [rule.id]: Number(event?.target?.value),
              }))}
            />
            <Text>pts</Text>
          </Inline>
        ))}
        <Button isDisabled={busy} onClick={() => load(fixVersion, { disabled, points })}>
          Rerun with these rules
        </Button>
      </Stack>

      <SectionMessage appearance="info">
        <Text>Honest limit: ShipGuard reads Jira evidence available to you. It does not invent CI, pull request, or deployment results. Missing evidence is reported as missing, never as a pass.</Text>
      </SectionMessage>
    </Stack>
  );
};

ForgeReconciler.render(<App />);
