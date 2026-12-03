import React, { ReactNode, useState } from 'react';
import type {
  CompactCheckpointProjection,
  DiffProjection,
  DoorwayEvent,
  HandoffCapsuleProjection,
  MergeAssessmentProjection,
  MeshMessageProjection,
  PermissionDecision,
  PermissionReceiptProjection,
  ProofProjection,
  TaskGraphProjection,
  TaskNodeStatus,
  TranscriptChunk,
  WorktreeProjection,
} from '@doorway/protocol';

// eslint-disable-next-line no-control-regex
const ANSI_REGEX = new RegExp('[\\x1B\\x1b]\\[[0-9;]*[a-zA-Z]', 'g');
function stripAnsi(text: string): string {
  return text.replace(ANSI_REGEX, '');
}

import { LiveAgentEvent } from './App';
import {
  latestLaunchOptionsFromEvents,
  orchestrationLanesFromEvents,
  launchOptionLabels,
  evidenceCountLabel,
  latestTimestampedEvents,
  latestThreadEventsBySequence,
  evidenceFeedItems,
  diffPreviewFiles,
  latestInlineHandoffCapsules,
  handoffCapsuleMetadata,
  handoffChangedFilePreview,
  handoffNextPromptText,
  selectedWorktree,
  worktreeMergeScore,
  latestMergeReviewAssessments,
  latestApprovalReceipts,
  sortPeerMessagesByEvidenceTime,
  peerMessageKindLabel,
  peerMessageRouteLabel,
  latestTaskGraphs,
} from './App.helpers';
import { useHarnessState } from './HarnessContext';

export function SessionActivityCapsule({
  agentEvents,
  threadEvents,
}: {
  readonly agentEvents: readonly LiveAgentEvent[];
  readonly threadEvents: readonly DoorwayEvent[];
}) {
  let setActiveSurface: any = undefined;
  try {
    const context = useHarnessState();
    setActiveSurface = context.setActiveSurface;
  } catch {
    // Safe fallback for isolated unit tests
  }

  if (agentEvents.length === 0 && threadEvents.length === 0) {
    return null;
  }

  const launchOptions = latestLaunchOptionsFromEvents(threadEvents);
  const orchestrationLanes = orchestrationLanesFromEvents({ threadEvents, agentEvents });

  return (
    <article className="message-capsule message-capsule--doorway message-capsule--session">
      <div className="message-meta">Doorway</div>
      <p>Current session evidence is attached to this thread.</p>
      <div className="orchestration-capsule">
        <div
          className="orchestration-header"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <span>Doorway session activity</span>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => setActiveSurface?.('terminal')}
              style={{
                background: 'rgba(0,0,0,0.05)',
                border: 'none',
                padding: '4px 8px',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: '500',
                cursor: 'pointer',
                color: '#111',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <svg
                width="10"
                height="10"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <polyline points="4 17 10 11 4 5" />
                <line x1="12" y1="19" x2="20" y2="19" />
              </svg>
              Open CLI
            </button>
            <span className="orchestration-status">
              {agentEvents.length > 0 ? 'Live' : 'Recorded'}
            </span>
          </div>
        </div>
        {launchOptions && (
          <div className="orchestration-pills" aria-label="Launch options">
            {launchOptionLabels(launchOptions).map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
        )}
        {orchestrationLanes.map((lane) => (
          <div className="orchestration-lane" key={lane.runId}>
            <div className="orchestration-lane__main">
              <div className="orchestration-lane__title">
                <strong>{lane.provider}</strong>
                <span>{lane.taskId}</span>
              </div>
              {lane.latestOutput ? <p>{lane.latestOutput}</p> : <p>{lane.runId}</p>}
            </div>
            <div className="orchestration-lane__meta">
              <small>{lane.status}</small>
              <small>{evidenceCountLabel(lane.evidenceCount, 'evidence')}</small>
              {lane.worktreeId && <small>{lane.worktreeId}</small>}
            </div>
          </div>
        ))}
        {latestTimestampedEvents(agentEvents, 3).map((event) => (
          <div className="agent-row" key={`${event.runId}-${event.timestamp}`}>
            <span>{event.type}</span>
            <small>{event.data}</small>
          </div>
        ))}
        {agentEvents.length === 0 &&
          orchestrationLanes.length === 0 &&
          latestThreadEventsBySequence(threadEvents, 3).map((event) => (
            <div className="agent-row" key={event.id}>
              <span>{event.type}</span>
              <small>sequence {event.sequence}</small>
            </div>
          ))}
      </div>
    </article>
  );
}

export function EvidenceFeedCapsule({ proofs }: { readonly proofs: readonly ProofProjection[] }) {
  const items = evidenceFeedItems(proofs);
  if (items.length === 0) {
    return null;
  }

  return (
    <article className="message-capsule message-capsule--doorway message-capsule--evidence">
      <div className="message-meta">Doorway evidence</div>
      <div className="thread-evidence-list" aria-label="Thread evidence">
        {items.map((item) => (
          <div className="thread-evidence-row" key={item.id}>
            <span>{item.kind}</span>
            <strong>{item.status}</strong>
            <small>{item.title}</small>
            <small>{item.detail}</small>
          </div>
        ))}
      </div>
    </article>
  );
}

export function PeerMessagesCapsule({
  peerMessages,
}: {
  readonly peerMessages: readonly MeshMessageProjection[];
}) {
  const latest = sortPeerMessagesByEvidenceTime(peerMessages).slice(0, 3);
  if (latest.length === 0) {
    return null;
  }

  return (
    <article className="message-capsule message-capsule--doorway message-capsule--evidence">
      <div className="message-meta">Agent Mesh</div>
      <div className="thread-evidence-list" aria-label="Agent Mesh messages">
        {latest.map((message) => (
          <div className="thread-evidence-row" key={message.id}>
            <span>{peerMessageKindLabel(message.kind)}</span>
            <strong>{message.status}</strong>
            <small>{peerMessageRouteLabel(message)}</small>
            <small>{message.content}</small>
          </div>
        ))}
      </div>
    </article>
  );
}

export function CompactCheckpointCapsule({
  checkpoints,
}: {
  readonly checkpoints: readonly CompactCheckpointProjection[];
}) {
  const checkpoint = checkpoints[checkpoints.length - 1];
  if (!checkpoint) {
    return null;
  }

  return (
    <article className="message-capsule message-capsule--doorway message-capsule--compact">
      <div className="message-meta">Compact checkpoint</div>
      <section className="compact-checkpoint" aria-label="Latest compact checkpoint">
        <div className="compact-checkpoint__head">
          <strong>{checkpoint.currentStatus.replace(/_/g, ' ')}</strong>
          <span>{checkpoint.originalGoal}</span>
        </div>
        <div className="compact-checkpoint__grid" aria-label="Compact checkpoint evidence">
          <span>{checkpoint.filesChanged.length} files</span>
          <span>{checkpoint.commandsRun.length} commands</span>
          <span>{checkpoint.tests.length} tests</span>
          <span>{checkpoint.errors.length} errors</span>
        </div>
        <p>{checkpoint.nextAction}</p>
      </section>
    </article>
  );
}

export function WarpBlockCapsule({
  terminalSession,
}: {
  readonly terminalSession: import('@doorway/protocol').TerminalProjection;
}) {
  if (!terminalSession) return null;

  return (
    <article className="message-capsule message-capsule--doorway message-capsule--warp-block">
      <div className="message-meta">Terminal</div>
      <div className="warp-block-header">
        <span className="warp-block-dir">{terminalSession.workingDirectory}</span>
        <code className="warp-block-cmd">{terminalSession.command || 'Process running...'}</code>
        <span className={`warp-block-status warp-block-status--${terminalSession.status}`}>
          {terminalSession.status}
        </span>
      </div>
      {terminalSession.lastOutput && (
        <div className="warp-block-output">
          <code>{stripAnsi(terminalSession.lastOutput).trim()}</code>
        </div>
      )}
      {terminalSession.exitClassification && (
        <div className="warp-block-exit" data-kind={terminalSession.exitClassification.kind}>
          <strong>{terminalSession.exitClassification.label}</strong>:{' '}
          {terminalSession.exitClassification.summary}
        </div>
      )}
    </article>
  );
}

export function DiffPreviewCapsule({ activeDiff }: { readonly activeDiff: DiffProjection | null }) {
  if (!activeDiff) {
    return null;
  }

  const files = diffPreviewFiles(activeDiff);
  if (files.length === 0) {
    return null;
  }

  return (
    <article className="message-capsule message-capsule--doorway message-capsule--diff">
      <div className="message-meta">Changed files</div>
      <div className="diff-feed" aria-label="Changed files preview">
        <div className="diff-feed-summary">
          <strong>{files.length} files shown</strong>
          <span>
            +{activeDiff.totalAdditions} -{activeDiff.totalDeletions}
          </span>
        </div>
        {files.map((file) => (
          <div
            className="diff-feed-row"
            data-status={file.status}
            key={`${file.status}-${file.path}`}
          >
            <span>{file.status}</span>
            <strong>{file.path}</strong>
            <small>
              +{file.additions} -{file.deletions}
            </small>
          </div>
        ))}
      </div>
    </article>
  );
}

export function InlineHandoffCapsule({
  handoffCapsules,
}: {
  readonly handoffCapsules: readonly HandoffCapsuleProjection[];
}) {
  const capsules = latestInlineHandoffCapsules(handoffCapsules);
  if (capsules.length === 0) {
    return null;
  }

  return (
    <>
      {capsules.map((capsule) => {
        const metadata = handoffCapsuleMetadata(capsule);
        const changedFilePreview = handoffChangedFilePreview(capsule, 3);
        const nextPrompt = handoffNextPromptText(capsule);
        return (
          <article
            className="message-capsule message-capsule--doorway message-capsule--handoff"
            key={capsule.id}
          >
            <div className="message-meta">Handoff capsule</div>
            <div className="handoff-feed" aria-label="Latest handoff capsule">
              <div className="handoff-feed__header">
                <strong>{capsule.summary}</strong>
                <span>{capsule.testStatus ?? 'unverified'}</span>
              </div>
              {metadata.length > 0 && (
                <div className="handoff-feed__meta">
                  {metadata.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
              )}
              <p>{capsule.latestIntent}</p>
              {changedFilePreview.files.length > 0 && (
                <div className="handoff-feed__files" aria-label="Handoff changed files">
                  {changedFilePreview.files.map((file) => (
                    <span key={file}>{file}</span>
                  ))}
                  {changedFilePreview.remaining > 0 && (
                    <span>{changedFilePreview.remaining} more files</span>
                  )}
                </div>
              )}
              {capsule.openQuestions.length > 0 && <small>{capsule.openQuestions[0]}</small>}
              {nextPrompt && <code>{nextPrompt}</code>}
            </div>
          </article>
        );
      })}
    </>
  );
}

export function ActiveWorktreeCapsule({
  worktrees,
  selectedWorktreePath,
  worktreeAssessments,
}: {
  readonly worktrees: readonly WorktreeProjection[];
  readonly selectedWorktreePath: string | null;
  readonly worktreeAssessments: ReadonlyMap<string, MergeAssessmentProjection>;
}) {
  // Every lane is a first-class citizen of the thread: the concept is
  // parallel lanes you can watch, not one hidden selection behind a drawer.
  // Clicking a lane selects it and loads its diff into the thread.
  let context: any = undefined;
  try {
    context = useHarnessState();
  } catch {
    // Safe fallback for isolated unit tests
  }
  const setSelectedWorktreePath = context?.setSelectedWorktreePath;
  const loadWorktreeDiff = context?.loadWorktreeDiff;
  const archiveWorktree = context?.archiveWorktree;
  const runLaneTests = context?.runLaneTests;
  const terminalSessions = context?.allTerminalSessions ?? [];
  const activeThreadExists = context?.activeThreadExists ?? true;
  const [archivingPath, setArchivingPath] = useState<string | null>(null);
  const [expandQuietLanes, setExpandQuietLanes] = useState(false);

  const lanes = worktrees.filter(
    (wt) => wt.branch.includes('doorway/') && wt.status !== 'archived'
  );
  if (lanes.length === 0) {
    return null;
  }

  // The lane row must tell the lane's live truth: is something actually
  // working in there right now? The terminal session knows — its status
  // is honest since startup reconciliation stops pretending dead processes
  // are alive. Windows path normalization applies here as everywhere.
  const canonPath = (value: string) => value.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
  const laneState = (worktreePath: string): { label: string; tone: string } | null => {
    const key = canonPath(worktreePath);
    const sessions = terminalSessions.filter(
      (session: { workingDirectory?: string }) =>
        typeof session.workingDirectory === 'string' && canonPath(session.workingDirectory) === key
    );
    if (sessions.length === 0) return null;
    const latest = sessions[sessions.length - 1] as {
      status?: string;
      exitCode?: number;
      detectedState?: string;
    };
    if (latest.status === 'running') {
      // The shell being alive only means the shell is alive. What knows
      // whether work is happening is whether output is flowing — chunk
      // timestamps are facts, never inference dressed up as verdict.
      const lastOutputAt = (latest as { lastOutputAt?: string }).lastOutputAt;
      const silentForMs = lastOutputAt ? Date.now() - new Date(lastOutputAt).getTime() : Infinity;
      if (silentForMs < 15000) return { label: 'working…', tone: 'running' };
      if (latest.detectedState === 'stuck') return { label: 'stuck', tone: 'failed' };
      return { label: 'quiet', tone: 'done' };
    }
    if (latest.exitCode === 0) return { label: 'exited clean', tone: 'done' };
    if (typeof latest.exitCode === 'number')
      return { label: `exited ${latest.exitCode}`, tone: 'failed' };
    return { label: 'no longer running', tone: 'lost' };
  };

  const openLane = (path: string) => {
    setSelectedWorktreePath?.(path);
    void loadWorktreeDiff?.(path);
  };

  const archiveLane = async (path: string) => {
    if (!archiveWorktree) return;
    setArchivingPath(path);
    try {
      await archiveWorktree(path);
    } catch {
      // The hook surfaces the error in the thread banner — no second voice here.
    } finally {
      setArchivingPath(null);
    }
  };

  const laneIsLive = (worktreePath: string): boolean =>
    terminalSessions.some(
      (session: { workingDirectory?: string; status?: string }) =>
        session.status === 'running' &&
        typeof session.workingDirectory === 'string' &&
        canonPath(session.workingDirectory) === canonPath(worktreePath)
    );
  const liveLanes = lanes.filter((wt) => laneIsLive(wt.path));
  const quietLanes = lanes.filter((wt) => !laneIsLive(wt.path));
  // A lane nobody is inside of is history, not noise: live lanes lead the
  // capsule; the quiet ones stay one honest disclosure away — never hidden
  // as if they did not happen, never shouting over the work that is alive.
  const quietPreview = 3;
  const hiddenQuietCount = Math.max(0, quietLanes.length - quietPreview);
  const orderedLanes = expandQuietLanes
    ? [...liveLanes, ...quietLanes]
    : [...liveLanes, ...quietLanes.slice(0, quietPreview)];

  return (
    <article className="message-capsule message-capsule--doorway message-capsule--worktree">
      <div className="message-meta">
        {lanes.length === 1 ? 'Lane' : `${lanes.length} lanes`}
        {quietLanes.length > 0 && liveLanes.length > 0 ? ` — ${liveLanes.length} live` : ''}
      </div>
      <div className="worktree-feed" aria-label="Agent lanes">
        {orderedLanes.map((worktree) => {
          const score = worktreeMergeScore(worktree, worktreeAssessments);
          const isSelected = worktree.path === selectedWorktreePath;
          return (
            <div
              className={`worktree-lane${isSelected ? ' worktree-lane--selected' : ''}`}
              key={worktree.id}
              role="button"
              tabIndex={0}
              onClick={() => openLane(worktree.path)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') openLane(worktree.path);
              }}
            >
              <div className="worktree-feed__header">
                <strong>{worktree.branch.replace(/^refs\/heads\/doorway\//, '')}</strong>
                <span className={`merge-badge merge-badge--${score}`}>{score}</span>
                {archiveWorktree && activeThreadExists && (
                  <span
                    className="worktree-lane-archive"
                    role="button"
                    tabIndex={0}
                    title="Archive lane"
                    onClick={(event) => {
                      event.stopPropagation();
                      void archiveLane(worktree.path);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.stopPropagation();
                        void archiveLane(worktree.path);
                      }
                    }}
                  >
                    {archivingPath === worktree.path ? '…' : '×'}
                  </span>
                )}
              </div>
              <div className="worktree-feed__meta">
                {(() => {
                  const state = laneState(worktree.path);
                  return (
                    <>
                      {state ? (
                        <span className={`worktree-lane-state worktree-lane-state--${state.tone}`}>
                          {state.label}
                        </span>
                      ) : null}
                      {runLaneTests &&
                        terminalSessions.some(
                          (session: { workingDirectory?: string; status?: string }) =>
                            session.status === 'running' &&
                            typeof session.workingDirectory === 'string' &&
                            canonPath(session.workingDirectory) === canonPath(worktree.path)
                        ) && (
                          <span
                            className="worktree-lane-runtests"
                            role="button"
                            tabIndex={0}
                            title="Type npm test into this lane's shell"
                            onClick={(event) => {
                              event.stopPropagation();
                              void runLaneTests(worktree.path).catch(() => undefined);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.stopPropagation();
                                void runLaneTests(worktree.path).catch(() => undefined);
                              }
                            }}
                          >
                            run tests
                          </span>
                        )}
                    </>
                  );
                })()}
                {worktree.status && <span>{worktree.status}</span>}
                {worktree.isActive && <span>active</span>}
                {isSelected && <span>diff below</span>}
              </div>
            </div>
          );
        })}
        {hiddenQuietCount > 0 && (
          <div
            className="worktree-lane worktree-lane--quiet-expander"
            role="button"
            tabIndex={0}
            onClick={() => setExpandQuietLanes((value) => !value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ')
                setExpandQuietLanes((value) => !value);
            }}
          >
            <div className="worktree-feed__meta">
              <span>
                {expandQuietLanes ? 'collapse' : `… and ${hiddenQuietCount} more quiet lanes`}
              </span>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export function TaskGraphCapsule({
  taskGraphs,
  updateGraphNodeStatus,
}: {
  readonly taskGraphs: readonly TaskGraphProjection[];
  readonly updateGraphNodeStatus?: (
    nodeId: string,
    status: TaskNodeStatus
  ) => void | Promise<unknown>;
}) {
  const graphs = latestTaskGraphs(taskGraphs);
  if (graphs.length === 0) {
    return null;
  }

  return (
    <>
      {graphs.map((graph) => (
        <article
          className="message-capsule message-capsule--doorway message-capsule--task-graph"
          key={graph.id}
        >
          <div className="message-meta">Task graph</div>
          <div className="task-graph-feed" aria-label="Persisted task graph">
            <div className="task-graph-feed__header">
              <strong>{graph.goal}</strong>
              <span>{graph.status}</span>
              <span>{graph.mode}</span>
            </div>
            <div className="task-graph-feed__meta">
              <span>{graph.nodes.length} nodes</span>
              <span>{graph.edges.length} edges</span>
              <span>{graph.id}</span>
            </div>
            {graph.nodes.map((node) => (
              <div className="task-graph-node" data-status={node.status} key={node.id}>
                <span>{node.role}</span>
                <strong>{node.status}</strong>
                <small>{node.acceptanceCriteria ?? node.worktreePolicy}</small>
                {updateGraphNodeStatus && (
                  <div className="task-graph-node__actions">
                    {node.status !== 'running' && (
                      <button
                        type="button"
                        onClick={() => void updateGraphNodeStatus(node.id, 'running')}
                      >
                        Mark running
                      </button>
                    )}
                    {node.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => void updateGraphNodeStatus(node.id, 'completed')}
                      >
                        Mark done
                      </button>
                    )}
                    {node.status !== 'failed' && (
                      <button
                        type="button"
                        onClick={() => void updateGraphNodeStatus(node.id, 'failed')}
                      >
                        Mark failed
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </article>
      ))}
    </>
  );
}

export function MergeReviewCapsule({
  mergeAssessments,
}: {
  readonly mergeAssessments: readonly MergeAssessmentProjection[];
}) {
  // The diff is the decision: a review that only displays status but offers
  // no way to act on it is a spectator, not a gate. When an assessment lacks
  // approval, the capsule itself carries the approve control.
  let context: any = undefined;
  try {
    context = useHarnessState();
  } catch {
    // Safe fallback for isolated unit tests
  }
  const worktrees = context?.worktrees ?? [];
  const approveWorktreeMerge = context?.approveWorktreeMerge;
  const rejectWorktreeMerge = context?.rejectWorktreeMerge;
  const createIntegrationMerge = context?.createIntegrationMerge;
  const [approvingTask, setApprovingTask] = useState<string | null>(null);
  const [rejectingTask, setRejectingTask] = useState<string | null>(null);
  const [mergingTask, setMergingTask] = useState<string | null>(null);
  const [mergedTasks, setMergedTasks] = useState<ReadonlySet<string>>(new Set());
  const [approveError, setApproveError] = useState<string | null>(null);

  const assessments = latestMergeReviewAssessments(mergeAssessments);
  if (assessments.length === 0) {
    return null;
  }

  const worktreeForTask = (taskId: string) =>
    worktrees.find(
      (wt: { branch?: string }) => typeof wt.branch === 'string' && wt.branch.includes(taskId)
    );

  const approve = async (taskId: string) => {
    const wt = worktreeForTask(taskId);
    if (!wt || !approveWorktreeMerge) return;
    setApproveError(null);
    setApprovingTask(taskId);
    try {
      await approveWorktreeMerge(wt.path);
    } catch (err) {
      setApproveError(err instanceof Error ? err.message : 'Approval failed');
    } finally {
      setApprovingTask(null);
    }
  };

  const mergeLane = async (taskId: string) => {
    const wt = worktreeForTask(taskId);
    if (!wt || !createIntegrationMerge) return;
    setApproveError(null);
    setMergingTask(taskId);
    try {
      const result = (await createIntegrationMerge(wt.path)) as {
        success?: boolean;
        conflicts?: readonly string[];
      };
      if (result?.success) {
        setMergedTasks((prev) => new Set([...prev, taskId]));
      } else {
        setApproveError(
          `Merge did not complete: ${(result?.conflicts ?? []).join(', ') || 'unknown reason'}`
        );
      }
    } catch (err) {
      setApproveError(err instanceof Error ? err.message : 'Merge failed');
    } finally {
      setMergingTask(null);
    }
  };

  const reject = async (taskId: string) => {
    const wt = worktreeForTask(taskId);
    if (!wt || !rejectWorktreeMerge) return;
    setApproveError(null);
    setRejectingTask(taskId);
    try {
      await rejectWorktreeMerge(wt.path);
    } catch (err) {
      setApproveError(err instanceof Error ? err.message : 'Rejection failed');
    } finally {
      setRejectingTask(null);
    }
  };

  return (
    <article className="message-capsule message-capsule--doorway message-capsule--merge-review">
      <div className="message-meta">Merge review</div>
      <div className="merge-review-list" aria-label="Merge review history">
        {assessments.map((assessment) => (
          <div className="merge-review-row" data-score={assessment.score} key={assessment.id}>
            <div className="merge-review-row__header">
              <strong>{assessment.score}</strong>
              <span>{assessment.cleanApply ? 'Clean apply' : 'Apply risk'}</span>
              <span>{assessment.testsPassed ? 'Tests passed' : 'Tests not passed'}</span>
              <span>{assessment.hasApproval ? 'Approved' : 'Approval missing'}</span>
            </div>
            <p>{assessment.reason}</p>
            {assessment.highRiskFiles.length > 0 && (
              <small>{assessment.highRiskFiles.length} high-risk files</small>
            )}
            <div className="merge-review-actions">
              {!assessment.hasApproval &&
                approveWorktreeMerge &&
                worktreeForTask(assessment.taskId) && (
                  <button
                    className="merge-review-approve"
                    type="button"
                    disabled={approvingTask !== null || rejectingTask !== null}
                    onClick={() => void approve(assessment.taskId)}
                  >
                    {approvingTask === assessment.taskId ? 'Approving…' : 'Approve merge'}
                  </button>
                )}
              {assessment.score === 'ready' &&
                createIntegrationMerge &&
                worktreeForTask(assessment.taskId) &&
                !mergedTasks.has(assessment.taskId) && (
                  <button
                    className="merge-review-approve"
                    type="button"
                    disabled={mergingTask !== null}
                    onClick={() => void mergeLane(assessment.taskId)}
                  >
                    {mergingTask === assessment.taskId ? 'Merging…' : 'Merge to integration'}
                  </button>
                )}
              {mergedTasks.has(assessment.taskId) && (
                <span className="merge-review-merged">merged to integration</span>
              )}
              {rejectWorktreeMerge &&
                worktreeForTask(assessment.taskId) &&
                !mergedTasks.has(assessment.taskId) && (
                  <button
                    className="merge-review-reject"
                    type="button"
                    disabled={approvingTask !== null || rejectingTask !== null}
                    onClick={() => void reject(assessment.taskId)}
                  >
                    {rejectingTask === assessment.taskId ? 'Rejecting…' : 'Reject'}
                  </button>
                )}
            </div>
          </div>
        ))}
        {approveError && <small className="merge-review-error">{approveError}</small>}
      </div>
    </article>
  );
}

export function ApprovalHistoryCapsule({
  permissionReceipts,
}: {
  readonly permissionReceipts: readonly PermissionReceiptProjection[];
}) {
  const receipts = latestApprovalReceipts(permissionReceipts);
  if (receipts.length === 0) {
    return null;
  }

  return (
    <article className="message-capsule message-capsule--doorway message-capsule--approval">
      <div className="message-meta">Approval history</div>
      <div className="approval-list" aria-label="Approval history">
        {receipts.map((receipt) => (
          <div className="approval-row" data-decision={receipt.decision} key={receipt.id}>
            <div>
              <strong>{receipt.decision}</strong>
              <span>{receipt.riskCategory.replace(/_/g, ' ')}</span>
            </div>
            <small>{receipt.command}</small>
            {receipt.userNotes && <small>{receipt.userNotes}</small>}
          </div>
        ))}
      </div>
    </article>
  );
}

export function ResultCard({
  synthesis,
}: {
  readonly synthesis: import('@doorway/protocol').UnifiedThreadSynthesisCreatedPayload;
}) {
  if (!synthesis) return null;

  return (
    <article className="message-capsule message-capsule--doorway message-capsule--result">
      <div className="message-meta">Agent Response Synthesis</div>
      <div className="result-card" aria-label="Result summary">
        <div className="result-card__header">
          <strong>Task Completed</strong>
          <span className="result-card__badge">{synthesis.agentCount} agent(s)</span>
        </div>
        <div className="result-card__body markdown-body">
          <pre
            style={{
              whiteSpace: 'pre-wrap',
              fontFamily: 'inherit',
              background: 'transparent',
              border: 'none',
              padding: 0,
              margin: 0,
            }}
          >
            {synthesis.summary}
          </pre>
        </div>
      </div>
    </article>
  );
}

export function PlanCard({
  graph,
}: {
  readonly graph: import('@doorway/protocol').TaskGraphProjection;
}) {
  if (!graph || graph.nodes.length === 0) return null;
  const completed = graph.nodes.filter((n) => n.status === 'completed').length;
  const total = graph.nodes.length;

  return (
    <article className="message-capsule message-capsule--doorway message-capsule--plan">
      <div className="message-meta">Execution Plan</div>
      <div className="plan-card" aria-label="Execution plan">
        <div className="plan-card__header">
          <strong>{graph.goal}</strong>
          <span>
            {completed} / {total} tasks completed
          </span>
        </div>
        <div className="plan-card__nodes">
          {graph.nodes.map((node, i) => (
            <div className="plan-node" data-status={node.status} key={node.id}>
              <div className="plan-node__indicator" />
              <div className="plan-node__content">
                <strong>
                  Step {i + 1}: {node.role}
                </strong>
                <small>{node.acceptanceCriteria || 'Execute task'}</small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
