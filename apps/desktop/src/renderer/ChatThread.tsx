/**
 * ChatThread — Simplified message view for chat-centric layout
 *
 * Shows messages, session activity, task graphs, etc.
 * No panel splitting - single column layout.
 */

import React from 'react';
import { motion } from 'framer-motion';
import { useHarnessState } from './HarnessContext';
import {
  EmptyState,
  MentionedText,
  messageCapsuleClassName,
  FirstRunProjectPanel,
  EmptyProjectThreadPanel,
} from './shared-ui';
import {
  SessionActivityCapsule,
  TaskGraphCapsule,
  ActiveWorktreeCapsule,
  CompactCheckpointCapsule,
  DiffPreviewCapsule,
  InlineHandoffCapsule,
  EvidenceFeedCapsule,
  PeerMessagesCapsule,
  MergeReviewCapsule,
  ApprovalHistoryCapsule,
  WarpBlockCapsule,
  ResultCard,
  PlanCard,
} from './chat-widgets';
import type { DoorwayEvent, MessageProjection, TerminalProjection } from '@doorway/protocol';

type TimelineItem =
  | { readonly type: 'message'; readonly data: MessageProjection; readonly timestamp: number }
  | { readonly type: 'terminal'; readonly data: TerminalProjection; readonly timestamp: number };

export interface QuestionRelayRequest {
  readonly runId: string;
  readonly sessionId: string;
  readonly threadId: string;
  readonly question: string;
  readonly context?: string;
  readonly suggestedResponses?: readonly string[];
}

export function shouldShowQuestionRelay(
  activeThreadId: string | undefined,
  request: QuestionRelayRequest | null | undefined
): request is QuestionRelayRequest {
  return Boolean(activeThreadId && request && request.threadId === activeThreadId);
}

export function canSubmitQuestionRelayAnswer(answer: string, loading: boolean): boolean {
  return !loading && answer.trim().length > 0;
}

export function questionRelayFromThreadEvents(
  activeThreadId: string | undefined,
  events: readonly DoorwayEvent[],
  liveRequest: QuestionRelayRequest | null | undefined
): QuestionRelayRequest | null {
  if (shouldShowQuestionRelay(activeThreadId, liveRequest)) {
    return liveRequest;
  }
  if (!activeThreadId) {
    return null;
  }

  const answeredClarificationIds = new Set(
    events
      .filter((event) => event.type === 'clarification.answered')
      .map((event) => payloadText(event.payload, 'clarificationId'))
      .filter((id): id is string => Boolean(id))
  );

  for (const event of [...events].sort((left, right) => right.sequence - left.sequence)) {
    if (event.type !== 'clarification.requested') {
      continue;
    }
    const clarificationId = payloadText(event.payload, 'clarificationId');
    if (!clarificationId || answeredClarificationIds.has(clarificationId)) {
      continue;
    }
    const threadId = payloadText(event.payload, 'threadId');
    if (threadId !== activeThreadId) {
      continue;
    }
    const runId = payloadText(event.payload, 'runId');
    const sessionId = payloadText(event.payload, 'sessionId');
    const question = payloadText(event.payload, 'question');
    if (!runId || !sessionId || !question) {
      continue;
    }
    return {
      runId,
      sessionId,
      threadId,
      question,
      ...(payloadText(event.payload, 'context')
        ? { context: payloadText(event.payload, 'context') }
        : {}),
      ...(payloadStringArray(event.payload, 'suggestedResponses')
        ? { suggestedResponses: payloadStringArray(event.payload, 'suggestedResponses') }
        : {}),
    };
  }

  return null;
}

export function ChatThread() {
  const {
    activeProject,
    activeThread,
    error,
    loading,
    selectProjectFolder,
    openProject,
    projectPath,
    setProjectPath,
    submitProject,
    threadTitle,
    setThreadTitle,
    submitThread,
    messages,
    agentEvents,
    threadEvents,
    taskGraphs,
    compactCheckpoints = [],
    updateGraphNodeStatus,
    worktrees,
    selectedWorktreePath,
    worktreeAssessments,
    terminalSessions,
    activeDiff,
    handoffCapsules,
    proofs,
    peerMessages,
    mergeAssessments,
    permissionReceipts,
    clarification,
    clarificationLoading,
    answerClarificationRequest,
    provider,
  } = useHarnessState();

  const timeline = React.useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [
      ...messages.map((m) => ({
        type: 'message' as const,
        data: m,
        timestamp: new Date(m.createdAt).getTime(),
      })),
      ...terminalSessions.map((t) => ({
        type: 'terminal' as const,
        data: t,
        timestamp: new Date(t.createdAt).getTime(),
      })),
    ];

    return items.sort((a, b) => a.timestamp - b.timestamp);
  }, [messages, terminalSessions, provider]);
  const questionRelay = React.useMemo(
    () => questionRelayFromThreadEvents(activeThread?.id, threadEvents, clarification),
    [activeThread?.id, clarification, threadEvents]
  );
  const synthesisEvent = threadEvents?.find((e) => e.type === 'unified_thread.synthesis_created');
  const synthesis = synthesisEvent?.payload as import('@doorway/protocol').UnifiedThreadSynthesisCreatedPayload | undefined;
  const latestGraph = taskGraphs?.[taskGraphs.length - 1];


  return (
    <div className="chat-thread thread-canvas" style={{ position: 'relative' }}>

      {timeline.length > 0 && (
        <motion.div
          className="message-list__stagger"
          initial="hidden"
          animate="visible"
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: { staggerChildren: 0.05 },
            },
          }}
          style={{ position: 'relative', zIndex: 1 }}
        >
          {timeline.map((item) => renderTimelineItem(item))}
        </motion.div>
      )}

      {activeThread && (
        <div style={{ position: 'relative', zIndex: 1 }}>
          {questionRelay && (
            <QuestionRelayCard
              request={questionRelay}
              loading={clarificationLoading}
              onAnswer={answerClarificationRequest}
            />
          )}
          <SessionActivityCapsule agentEvents={agentEvents} threadEvents={threadEvents} />
          {synthesis && <ResultCard synthesis={synthesis} />}
          {latestGraph && <PlanCard graph={latestGraph} />}
          <TaskGraphCapsule taskGraphs={taskGraphs} updateGraphNodeStatus={updateGraphNodeStatus} />
          <ActiveWorktreeCapsule
            worktrees={worktrees}
            selectedWorktreePath={selectedWorktreePath}
            worktreeAssessments={worktreeAssessments}
          />
          <CompactCheckpointCapsule checkpoints={compactCheckpoints} />
          <DiffPreviewCapsule activeDiff={activeDiff} />
          <InlineHandoffCapsule handoffCapsules={handoffCapsules} />
          <EvidenceFeedCapsule proofs={proofs} />
          <PeerMessagesCapsule peerMessages={peerMessages} />
          <MergeReviewCapsule mergeAssessments={mergeAssessments} />
          <ApprovalHistoryCapsule permissionReceipts={permissionReceipts} />
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}
    </div>
  );
}

function payloadRecord(payload: DoorwayEvent['payload']): Readonly<Record<string, unknown>> {
  return typeof payload === 'object' && payload !== null
    ? (payload as Readonly<Record<string, unknown>>)
    : {};
}

function payloadText(payload: DoorwayEvent['payload'], key: string): string | undefined {
  const value = payloadRecord(payload)[key];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function payloadStringArray(
  payload: DoorwayEvent['payload'],
  key: string
): readonly string[] | undefined {
  const value = payloadRecord(payload)[key];
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
    return undefined;
  }
  return value;
}

export function QuestionRelayCard({
  request,
  loading,
  onAnswer,
}: {
  readonly request: QuestionRelayRequest;
  readonly loading: boolean;
  readonly onAnswer: (answer: string) => void | Promise<unknown>;
}) {
  const [answer, setAnswer] = React.useState('');
  const trimmedAnswer = answer.trim();

  const submitAnswer = (value: string) => {
    const trimmed = value.trim();
    if (!canSubmitQuestionRelayAnswer(value, loading)) {
      return;
    }
    void onAnswer(trimmed);
    setAnswer('');
  };

  return (
    <motion.article
      className="message-capsule message-capsule--doorway question-relay-card"
      aria-label="Question relay"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
    >
      <div className="message-meta">Doorway relay</div>
      <div className="question-relay-card__header">
        <span className="section-label">Worker is asking</span>
        <code>{request.sessionId}</code>
      </div>
      <p className="question-relay-card__question">{request.question}</p>
      {request.context && <p className="question-relay-card__context">{request.context}</p>}
      {request.suggestedResponses && request.suggestedResponses.length > 0 && (
        <div className="question-relay-card__suggestions" aria-label="Suggested answers">
          {request.suggestedResponses.map((suggestion) => (
            <button
              type="button"
              disabled={loading}
              key={suggestion}
              onClick={() => submitAnswer(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
      <form
        className="question-relay-card__form"
        onSubmit={(event) => {
          event.preventDefault();
          submitAnswer(answer);
        }}
      >
        <input
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          placeholder="Answer the worker"
          aria-label="Clarification answer"
          disabled={loading}
        />
        <button type="submit" disabled={!canSubmitQuestionRelayAnswer(trimmedAnswer, loading)}>
          Send
        </button>
      </form>
    </motion.article>
  );
}

function renderTimelineItem(item: TimelineItem) {
  if (item.type === 'message') {
    const message = item.data;
    const isUser = message.role === 'user';
    const time = new Date(message.createdAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (isUser) {
      return (
        <motion.div
          className="chat-message user"
          key={message.id}
          variants={{
            hidden: { opacity: 0, y: 8 },
            visible: { opacity: 1, y: 0 },
          }}
          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        >
          <div className="message-bubble user">
            <MentionedText text={message.content} />
          </div>
        </motion.div>
      );
    }

    return (
      <motion.div
        className="chat-message assistant"
        key={message.id}
        variants={{
          hidden: { opacity: 0, y: 8 },
          visible: { opacity: 1, y: 0 },
        }}
        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
      >
        <div className="message-bubble assistant">
          <div className="assistant-header">
            Doorway Assistant <span className="assistant-time">{time}</span>
          </div>
          <div className="assistant-text">
            <MentionedText text={message.content} />
          </div>
        </div>
      </motion.div>
    );
  }

  const session = item.data;

  return (
    <motion.div
      key={session.id}
      variants={{
        hidden: { opacity: 0, y: 8 },
        visible: { opacity: 1, y: 0 },
      }}
      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
    >
      <WarpBlockCapsule terminalSession={session} />
    </motion.div>
  );
}
