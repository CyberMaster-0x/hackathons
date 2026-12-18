import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Text, Strong, Em, Heading, Stack, Inline, Lozenge, Badge, Button, SectionMessage,
  Spinner, Select, Checkbox, Textfield, ProgressBar, Box, xcss, Tabs, TabList, Tab,
  TabPanel, DynamicTable, DonutChart, HorizontalBarChart, EmptyState, ErrorMessage,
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

const severityAppearance = { critical: 'removed', high: 'moved', medium: 'inprogress' };
const gateAppearance = { pass: 'success', warn: 'moved', fail: 'removed' };
const gateLabel = { pass: 'PASS', warn: 'CHECK', fail: 'BLOCKING' };

const cardStyle = xcss({
  backgroundColor: 'color.background.neutral.subtle',
  borderColor: 'color.border',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderRadius: 'radius.large',
  padding: 'space.300',
});
const heroStyle = (score) => xcss({
  backgroundColor: score >= 80
    ? 'color.background.success'
    : score >= 55 ? 'color.background.warning' : 'color.background.danger',
  borderColor: 'color.border',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderRadius: 'radius.large',
  padding: 'space.300',
});
const kpiStyle = xcss({
  backgroundColor: 'color.background.neutral.subtle',
  borderColor: 'color.border',
  borderWidth: 'border.width',
  borderStyle: 'solid',
  borderRadius: 'radius.medium',
  padding: 'space.200',
});

const Kpi = ({ label, value, appearance }) => (
  <Box xcss={kpiStyle}>
    <Stack space="space.050" alignInline="center">
      <Badge appearance={appearance} max={false}>{value}</Badge>
      <Text>{label}</Text>
    </Stack>
  </Box>
);

const App = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [fixVersion, setFixVersion] = useState(null);
  const [disabled, setDisabled] = useState([]);
  const [points, setPoints] = useState({});
  const [pointErrors, setPointErrors] = useState({});
  const [confirmCreate, setConfirmCreate] = useState(false);
  const [confirmPost, setConfirmPost] = useState(false);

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
    if (!confirmCreate) { setConfirmCreate(true); setConfirmPost(false); return; }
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

  const topBlocker = data?.blockers?.[0] || data?.risks?.find((r) => r.appliedPoints < 0);
  const postSummary = async () => {
    if (!topBlocker) return;
    if (!confirmPost) { setConfirmPost(true); setConfirmCreate(false); return; }
    setBusy(true); setConfirmPost(false);
    try {
      const res = await invoke('postSummary', {
        projectKey: data.projectKey,
        fixVersion: data.fixVersion || undefined,
        issueKey: topBlocker.issueKey,
        ruleConfig: { disabled, points },
      });
      setNotice({
        appearance: 'success',
        text: `Risk summary posted to ${res.postedTo}. Verdict ${res.verdict}, ${res.score} out of 100.`,
      });
    } catch (e) {
      setNotice({ appearance: 'error', text: `Could not post summary: ${e.message || e}` });
    } finally { setBusy(false); }
  };

  // Points are validated here, in plain sight, before any rerun. An invalid
  // value must never silently change the score (live-test bug: 31 and -1.5
  // quietly altered the result with no message).
  const rerunWithRules = () => {
    const errors = {};
    const cleanPoints = {};
    for (const rule of data.rules) {
      const raw = points[rule.id];
      if (raw === undefined) continue;
      const text = String(raw).trim();
      if (text === '') { errors[rule.id] = 'Enter a whole number between -30 and 0, or reset the rules.'; continue; }
      const value = Number(text);
      if (!Number.isInteger(value) || value < -30 || value > 0) {
        errors[rule.id] = `"${text}" is not valid. Points must be a whole number between -30 and 0.`;
        continue;
      }
      cleanPoints[rule.id] = value;
    }
    setPointErrors(errors);
    if (Object.keys(errors).length > 0) {
      setNotice({
        appearance: 'error',
        text: 'Some rule points are not valid, so ShipGuard did not rerun and the score above is unchanged. Fix the marked fields and rerun.',
      });
      return;
    }
    setPoints(cleanPoints);
    load(fixVersion, { disabled, points: cleanPoints });
  };

  if (error && !data) return <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!data) {
    return (
      <Stack space="space.200">
        <Heading size="large">ShipGuard Release Risk Radar</Heading>
        <Inline space="space.100" alignBlock="center">
          <Spinner /><Text>Reading live Jira evidence and scoring this release…</Text>
        </Inline>
      </Stack>
    );
  }

  const blockers = data.blockers || data.risks.filter((r) => r.appliedPoints < 0);
  const cappedRisks = data.cappedRisks || data.risks.filter((r) => r.appliedPoints === 0);
  const versionOptions = [
    { label: 'All open work and recent done work', value: '' },
    ...(data.versions || []).map((v) => ({
      label: `${v.name}${v.released ? ' (released)' : ''}`, value: v.name,
    })),
  ];
  const donutData = [
    { type: 'score', label: `Score ${data.score}`, value: Math.max(data.score, 1) },
    { type: 'deductions', label: `Deductions ${100 - data.score}`, value: Math.max(100 - data.score, 1) },
  ];
  const breakdownData = data.breakdown
    .filter((item) => item.appliedPoints < 0)
    .map((item) => ({ rule: item.label, points: Math.abs(item.appliedPoints) }));

  return (
    <Stack space="space.300">
      <Stack space="space.150">
        <Heading size="large">ShipGuard Release Risk Radar</Heading>
        <Text>
          Can we ship? ShipGuard answers from live Jira evidence. Every deduction names
          the issue, the owner, the evidence source, and the next action. Missing
          evidence is reported as missing, never as a pass.
        </Text>
        <Select
          options={versionOptions}
          value={versionOptions.find((o) => o.value === (fixVersion || ''))}
          placeholder="Choose release scope"
          onChange={(option) => {
            const version = option?.value || null;
            setFixVersion(version); setConfirmCreate(false); setConfirmPost(false);
            load(version, { disabled, points });
          }}
        />
        {(data.versions || []).length === 0 && (
          <Text>
            <Em>
              This project has no Jira fixVersions yet, so ShipGuard is assessing all open
              work. Create a version under Releases in Jira to scope the check to one release.
            </Em>
          </Text>
        )}
        <Text><Strong>Scope:</Strong>{` ${data.scope} · Project ${data.projectKey}`}</Text>
      </Stack>

      <Box xcss={heroStyle(data.score)}>
        <Inline space="space.300" alignBlock="center" shouldWrap>
          <Stack space="space.150">
            <Text><Strong>RELEASE VERDICT</Strong></Text>
            <Heading size="xlarge">{data.verdict}</Heading>
            <Inline space="space.150" alignBlock="center">
              <Lozenge appearance={data.score >= 80 ? 'success' : data.score >= 55 ? 'moved' : 'removed'}>
                {`${data.score} / 100`}
              </Lozenge>
              <Text>{`${data.counts.gatesPassed} of ${data.counts.gatesTotal} release gates passed`}</Text>
            </Inline>
            <ProgressBar value={data.score / 100} ariaLabel="ShipGuard release score" />
            <Text>
              {topBlocker
                ? `Biggest blocker: ${topBlocker.evidence} Owner: ${topBlocker.owner}.`
                : 'No score blockers found by the current rules in this scope.'}
            </Text>
            {data.projectedScore > data.score && (
              <Text>
                <Strong>{`Fix the top 3 actions and the score lifts to about ${data.projectedScore} / 100.`}</Strong>
              </Text>
            )}
          </Stack>
          <DonutChart
            data={donutData}
            colorAccessor="type"
            labelAccessor="label"
            valueAccessor="value"
            title="Release score"
            subtitle={`${data.score} out of 100`}
            height={240}
            width={280}
            showMarkLabels
          />
        </Inline>
      </Box>

      <Inline space="space.200" shouldWrap>
        <Kpi label="Open issues" value={data.counts.open} appearance="primary" />
        <Kpi label="Critical risks" value={data.counts.critical} appearance="danger" />
        <Kpi label="Blocked" value={data.counts.blocked} appearance="warning" />
        <Kpi label="Unassigned" value={data.counts.unassigned} appearance="warning" />
        <Kpi label="Gates passed" value={`${data.counts.gatesPassed}/${data.counts.gatesTotal}`} appearance="success" />
      </Inline>

      {error && <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>}
      {notice && <SectionMessage appearance={notice.appearance}><Text>{notice.text}</Text></SectionMessage>}
      {(data.ruleWarnings || []).length > 0 && (
        <SectionMessage appearance="warning">
          <Text>{data.ruleWarnings.join(' ')}</Text>
        </SectionMessage>
      )}
      {confirmCreate && (
        <SectionMessage appearance="warning">
          <Text>{`This will create up to ${Math.min(10, data.checklist.length)} real Jira subtasks, highest impact first. Existing identical subtasks will be reused, not duplicated. Select the button again to confirm.`}</Text>
        </SectionMessage>
      )}
      {confirmPost && topBlocker && (
        <SectionMessage appearance="warning">
          <Text>{`This will post the verdict, gates, score breakdown, and top risks as a comment on ${topBlocker.issueKey}. Select the button again to confirm.`}</Text>
        </SectionMessage>
      )}
      <Inline space="space.150" shouldWrap>
        <Button appearance="primary" isDisabled={busy || data.checklist.length === 0} onClick={createChecklist}>
          {busy ? 'Working…' : confirmCreate ? 'Confirm create mitigation subtasks' : 'Create mitigation checklist as subtasks'}
        </Button>
        <Button isDisabled={busy || !topBlocker} onClick={postSummary}>
          {confirmPost ? 'Confirm post risk summary' : 'Post risk summary comment'}
        </Button>
        <Button isDisabled={busy} onClick={() => openRovo(
          `What will block project ${data.projectKey}${data.fixVersion ? ` release ${data.fixVersion}` : ''}? Use the get-release-risk action with projectKey ${data.projectKey}${data.fixVersion ? ` and fixVersion ${data.fixVersion}` : ''}.`,
          setNotice,
        )}>
          Ask ShipGuard in Rovo
        </Button>
        <Button isDisabled={busy} onClick={() => load(fixVersion, { disabled, points })}>
          Refresh evidence
        </Button>
      </Inline>

      <Tabs id="shipguard-dashboard">
        <TabList>
          <Tab>Overview</Tab>
          <Tab>{`Risks (${blockers.length})`}</Tab>
          <Tab>Owners</Tab>
          <Tab>Scoring rules</Tab>
        </TabList>

        <TabPanel>
          <Stack space="space.300">
            <Box xcss={cardStyle}>
              <Stack space="space.200">
                <Heading size="medium">Release gates</Heading>
                <Text>Six plain questions a release lead asks before Friday. A gate only passes on evidence.</Text>
                {data.gates.map((gate) => (
                  <Inline key={gate.id} space="space.150" alignBlock="center" shouldWrap>
                    <Lozenge appearance={gateAppearance[gate.status]}>{gateLabel[gate.status]}</Lozenge>
                    <Text><Strong>{gate.label}</Strong>{` — ${gate.detail}`}</Text>
                  </Inline>
                ))}
              </Stack>
            </Box>

            <Box xcss={cardStyle}>
              <Stack space="space.200">
                <Heading size="medium">Next best actions</Heading>
                {data.checklist.length === 0 && (
                  <EmptyState
                    header="Nothing to fix in this scope"
                    description="No score blockers were found by the current rules. Keep the evidence fresh and refresh before you ship."
                  />
                )}
                {data.checklist.slice(0, 5).map((item, i) => (
                  <Inline key={`${item.issueKey}-${i}`} space="space.150" alignBlock="center" shouldWrap>
                    <Badge appearance="primary">{i + 1}</Badge>
                    <Lozenge appearance={severityAppearance[item.severity] || 'default'}>{item.severity}</Lozenge>
                    <Text>
                      <Strong>{item.issueKey}</Strong>
                      {` ${item.title} Owner: ${item.owner}. Worth ${Math.abs(item.appliedPoints || 0)} pts.`}
                    </Text>
                  </Inline>
                ))}
              </Stack>
            </Box>

            <Box xcss={cardStyle}>
              <Stack space="space.200">
                <Heading size="medium">Where the points went</Heading>
                {breakdownData.length === 0 && <Text>No deductions. This scope looks ready under the current rules.</Text>}
                {breakdownData.length > 0 && (
                  <HorizontalBarChart
                    data={breakdownData}
                    xAccessor="rule"
                    yAccessor="points"
                    title="Points deducted by rule"
                    subtitle="Per-rule caps stop one noisy rule burying the verdict"
                    height={Math.max(220, breakdownData.length * 52)}
                  />
                )}
                {data.breakdown.map((item) => (
                  <Inline key={item.id} space="space.100" alignBlock="center" shouldWrap>
                    <Lozenge appearance={item.appliedPoints < 0 ? 'moved' : 'default'}>{`${item.appliedPoints} pts`}</Lozenge>
                    <Text>{`${item.label} · ${item.count} issue${item.count === 1 ? '' : 's'}${item.enabled ? '' : ' · turned off for this check'}`}</Text>
                  </Inline>
                ))}
              </Stack>
            </Box>
          </Stack>
        </TabPanel>

        <TabPanel>
          <Stack space="space.300">
            <Heading size="medium">What can block this release</Heading>
            <Text>Sorted by impact on the score. Every row carries its evidence, source, and confidence.</Text>
            {blockers.length === 0 && (
              <EmptyState
                header="No release blockers found"
                description="The current rules found nothing deducting points in this scope. Missing evidence would still be reported here, never hidden."
              />
            )}
            {blockers.length > 0 && (
              <DynamicTable
                caption="ShipGuard release risks sorted by impact"
                head={{
                  cells: [
                    { key: 'issue', content: 'Issue' },
                    { key: 'risk', content: 'Risk and evidence' },
                    { key: 'owner', content: 'Owner' },
                    { key: 'points', content: 'Points' },
                    { key: 'next', content: 'Next action' },
                  ],
                }}
                rows={blockers.map((risk, i) => ({
                  key: `${risk.issueKey}-${risk.ruleId}-${i}`,
                  cells: [
                    { key: 'issue', content: `${risk.issueKey} — ${risk.summary}` },
                    {
                      key: 'risk',
                      content: `${risk.severity.toUpperCase()}. ${risk.evidence} Source: ${risk.source}. Confidence: ${risk.confidence}.`,
                    },
                    { key: 'owner', content: risk.owner },
                    { key: 'points', content: `${risk.appliedPoints}` },
                    { key: 'next', content: risk.action },
                  ],
                }))}
                rowsPerPage={10}
              />
            )}
            {cappedRisks.length > 0 && (
              <Box xcss={cardStyle}>
                <Stack space="space.150">
                  <Heading size="small">Also found, already counted in the cap</Heading>
                  <Text>
                    These are real findings, but their rule already reached its points cap, so they
                    deduct 0 more points and are not listed as score blockers.
                  </Text>
                  {cappedRisks.map((risk, i) => (
                    <Text key={`${risk.issueKey}-${risk.ruleId}-${i}`}>
                      {`${risk.issueKey} — ${risk.evidence} Owner: ${risk.owner}. Next: ${risk.action}`}
                    </Text>
                  ))}
                </Stack>
              </Box>
            )}
          </Stack>
        </TabPanel>

        <TabPanel>
          <Stack space="space.200">
            <Heading size="medium">Accountability by owner</Heading>
            <Text>Who carries the release risk, and how many points their items deduct.</Text>
            {(data.ownerLoad || []).length === 0 && <Text>No owner carries a score deduction in this scope.</Text>}
            {(data.ownerLoad || []).map((entry) => (
              <Box key={entry.owner} xcss={kpiStyle}>
                <Inline space="space.150" alignBlock="center" shouldWrap>
                  <Lozenge appearance={entry.owner === 'Unassigned' ? 'removed' : 'inprogress'}>
                    {`${entry.points} pts`}
                  </Lozenge>
                  <Text>
                    <Strong>{entry.owner}</Strong>
                    {` — ${entry.risks} risk${entry.risks === 1 ? '' : 's'} on ${entry.issues.join(', ')}`}
                  </Text>
                </Inline>
              </Box>
            ))}
          </Stack>
        </TabPanel>

        <TabPanel>
          <Stack space="space.200">
            <Heading size="medium">Scoring rules for this check</Heading>
            <Text>
              Clear rules, not a black box. Turn rules off or change points, then rerun.
              Points must be a whole number between -30 and 0. Invalid values are marked
              and the score does not change until you fix them.
            </Text>
            {data.rules.map((rule) => (
              <Stack key={rule.id} space="space.050">
                <Inline space="space.100" alignBlock="center" shouldWrap>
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
                    isInvalid={Boolean(pointErrors[rule.id])}
                    value={String(points[rule.id] ?? rule.points)}
                    onChange={(event) => {
                      setPoints((current) => ({ ...current, [rule.id]: event?.target?.value }));
                      setPointErrors((current) => ({ ...current, [rule.id]: undefined }));
                    }}
                  />
                  <Text>pts</Text>
                </Inline>
                {pointErrors[rule.id] && <ErrorMessage>{pointErrors[rule.id]}</ErrorMessage>}
              </Stack>
            ))}
            <Inline space="space.150">
              <Button appearance="primary" isDisabled={busy} onClick={rerunWithRules}>
                Rerun with these rules
              </Button>
              <Button
                isDisabled={busy}
                onClick={() => {
                  setDisabled([]); setPoints({}); setPointErrors({});
                  load(fixVersion, { disabled: [], points: {} });
                }}
              >
                Reset rules
              </Button>
            </Inline>
          </Stack>
        </TabPanel>
      </Tabs>

      <SectionMessage appearance="info">
        <Text>
          Honest limit: ShipGuard reads Jira evidence available to you, including summary,
          description, comments, labels, linked issues, subtasks, and fixVersions. It does
          not invent CI, pull request, or deployment results. ShipGuard advises with
          evidence; humans decide whether to ship.
        </Text>
      </SectionMessage>
    </Stack>
  );
};

ForgeReconciler.render(<App />);
