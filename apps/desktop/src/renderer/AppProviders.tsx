/**
 * AppProviders — State management extracted from App.tsx
 *
 * Builds the context value from useDoorway() and local state.
 * All the complex state logic lives here, extracted from the layout component.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { useDoorway } from './hooks';
import { HarnessStateProvider } from './HarnessContext';
import type {
  AgentLaunchMode,
  AgentPermissionProfile,
  AgentPtyMode,
  AgentWorktreeStrategy,
} from '@doorway/protocol';
import type {
  ComposerPolicySummaryItem,
  ComposerMentionTarget,
} from './shared-ui';
import type { SlashCommand } from './shared-ui';
import {
  composerMentionTargets,
  filteredMentionTargets,
  applyMentionTargetToPrompt,
  launchProviderFromMentions,
  launchModelFromMentions,
  buildComposerLaunchOptions,
  composerLaunchPreflight,
  surfaceForSlashCommand,
  latestAssessmentsByTask,
  worktreeSafetySummary,
  sortMergeAssessmentsByEvidenceTime,
  sortProofsByEvidenceTime,
  sortPermissionReceiptsByEvidenceTime,
  filterPermissionReceiptsByDecision,
  filterProofsByStatus,
  filterMergeAssessmentsByScore,
  latestThreadEventsBySequence,
  filterHandoffCapsulesByUsage,
  sortHandoffCapsulesByEvidenceTime,
  sortHandoffUsedEventsByEvidenceTime,
  surfaceDrawerStatusLabel,
  worktreeFirstActionPrompt,
  composerPolicySummary,
} from './App';
import type { PermissionDecision } from '@doorway/protocol';
import { permissionDecisionTerminalInput } from './hooks';

interface AppProvidersProps {
  children: React.ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  const doorwayState = useDoorway();
  const {
    projects,
    activeProject,
    projectMemorySources,
    projectPlugins,
    automations,
    automationRuns,
    providerModels,
    toolCapabilities,
    threads,
    activeThread,
    messages,
    threadEvents,
    proofs,
    permissionReceipts,
    mergeAssessments,
    handoffCapsules,
    peerMessages,
    taskGraphs,
    agentEvents,
    activeTerminalSessionId,
    terminalSessions,
    terminalTranscript,
    terminalInputs,
    worktrees,
    selectedWorktreePath,
    activeDiff,
    browserState,
    browserActions,
    threadReplayVerification,
    loading,
    error,
    setError,
    openProject,
    selectProject,
    createThread,
    selectThread,
    launchAgent,
    launchBestOfN,
    selectTerminalSession,
    writeActiveTerminal,
    resizeActiveTerminal,
    stopActiveTerminal,
    launchBrowser,
    toggleBrowserControl,
    loadWorktreeDiff,
    evaluateMergeReadiness,
    approveWorktreeMerge,
    createIntegrationMerge,
    forkWorktree,
    archiveWorktree,
    exportRollbackPatch,
    createHandoff,
    createCompactCheckpoint,
    updateGraphNodeStatus,
    decidePermission,
    copyText,
    exportBrowserEvidence,
    exportThreadReplay,
    openPath,
    setToolEnabled,
    createProjectAutomation,
    updateProjectAutomation,
    deleteProjectAutomation,
    loadAutomationRuns,
    runProjectAutomationNow,
  } = doorwayState;

  // Local state
  const [prompt, setPrompt] = useState('');
  const [projectPath, setProjectPath] = useState('');
  const [threadTitle, setThreadTitle] = useState('');
  const [provider, setProvider] = useState('agy');
  const [modelId, setModelId] = useState('');
  const [composerMode, setComposerMode] = useState<AgentLaunchMode>('/build');
  const [permissionProfile, setPermissionProfile] = useState<AgentPermissionProfile>('ask-writes');
  const [worktreeStrategy, setWorktreeStrategy] = useState<AgentWorktreeStrategy>('auto-worktree');
  const [ptyMode, setPtyMode] = useState<AgentPtyMode>('doorway-pty');
  const [showCommands, setShowCommands] = useState(false);


  // Keyboard shortcut for Cmd+K
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setShowCommands(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);


  // Derived state
  const selectedProviderModel = useMemo(
    () => providerModels.find((model) => model.modelId === modelId),
    [modelId, providerModels]
  );

  const mentionTargets = useMemo(
    () =>
      composerMentionTargets(providerModels, {
        activeProject,
        worktrees,
        macros: ['/build', '/debug', '/review', '/plan', '/handoff', '/compact', '/test', '/browser', '/merge', '/tools', '/plugins', '/automations'] as SlashCommand[],
      }),
    [activeProject, providerModels, worktrees]
  );

  const activeMentionTargets = useMemo(
    () => filteredMentionTargets(prompt, mentionTargets),
    [mentionTargets, prompt]
  );

  const policySummary = useMemo(
    () =>
      composerPolicySummary({
        permissionProfile,
        worktreeStrategy,
        ptyMode,
        tools: toolCapabilities,
        activeProject,
      }),
    [activeProject, permissionProfile, ptyMode, toolCapabilities, worktreeStrategy]
  );

  const launchPreflight = useMemo(
    () =>
      composerLaunchPreflight({
        provider,
        prompt,
        mentionTargets,
        tools: toolCapabilities,
      }),
    [mentionTargets, prompt, provider, toolCapabilities]
  );

  const isComposerBlocked = Boolean(activeThread && !launchPreflight.canSubmit);
  const worktreeAssessments = useMemo(
    () => latestAssessmentsByTask(mergeAssessments),
    [mergeAssessments]
  );
  const worktreeSummary = useMemo(
    () => worktreeSafetySummary(worktrees, worktreeAssessments),
    [worktreeAssessments, worktrees]
  );
  const worktreeFirstActionPromptText = useMemo(
    () => worktreeFirstActionPrompt(activeThread),
    [activeThread]
  );
  const worktreeFirstActionPreflight = useMemo(
    () =>
      composerLaunchPreflight({
        provider,
        prompt: worktreeFirstActionPromptText,
        mentionTargets,
        tools: toolCapabilities,
      }),
    [mentionTargets, provider, toolCapabilities, worktreeFirstActionPromptText]
  );
  const worktreeFirstActionBlockedReason =
    activeThread && !worktreeFirstActionPreflight.canSubmit
      ? worktreeFirstActionPreflight.reason
      : undefined;

  const evidenceRecordCount =
    handoffCapsules.length +
    permissionReceipts.length +
    proofs.length +
    peerMessages.length +
    browserActions.length;

  // Actions
  const submitPrompt = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;

    if (!activeProject) {
      setError('Open a project before starting an agent run.');
      return;
    }
    if (activeThread && !launchPreflight.canSubmit) {
      setError(launchPreflight.reason ?? 'Selected worker is disabled for this thread.');
      return;
    }

    const launchProvider = launchPreflight.provider;
    const launchModelId = launchModelFromMentions(
      trimmed,
      selectedProviderModel?.modelId,
      mentionTargets
    );
    const launchOptions = buildComposerLaunchOptions({
      mode: composerMode,
      permissionProfile,
      worktreeStrategy,
      ptyMode,
      ...(launchModelId ? { modelId: launchModelId } : {}),
    });


    await launchAgent(trimmed, launchProvider, launchOptions);


    setPrompt('');
    setShowCommands(false);
  };

  const submitProject = async () => {
    const trimmed = projectPath.trim();
    if (!trimmed || loading) return;
    await openProject(trimmed);
    setProjectPath('');
  };

  const submitThread = async () => {
    if (!activeProject || loading) return;
    const thread = await createThread(threadTitle.trim() || undefined);
    if (thread) setThreadTitle('');
  };

  const runSlashCommand = async (command: SlashCommand) => {
    if (command === '/compact') {
      try {
        const checkpoint = await createCompactCheckpoint();
        if (checkpoint) {
          setPrompt(checkpoint.nextPrompt);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create compact checkpoint');
      }
      setShowCommands(false);
      return;
    }

    setPrompt((current) => `${current.trimStart()}${current.trim() ? ' ' : ''}${command} `);
    setShowCommands(false);
  };

  const applyComposerMention = (target: ComposerMentionTarget) => {
    setPrompt((current) => applyMentionTargetToPrompt(current, target));
    if (target.provider) {
      setProvider(target.provider);
    }
    if (target.modelId) {
      setModelId(target.modelId);
    }
  };

  // Build context value
  const contextValue = {
    ...doorwayState,
    prompt,
    setPrompt,
    projectPath,
    setProjectPath,
    threadTitle,
    setThreadTitle,
    provider,
    setProvider,
    modelId,
    setModelId,
    composerMode,
    setComposerMode,
    permissionProfile,
    setPermissionProfile,
    worktreeStrategy,
    setWorktreeStrategy,
    ptyMode,
    setPtyMode,
    showCommands,
    setShowCommands,
    activeMentionTargets,
    policySummary,
    launchPreflight,
    isComposerBlocked,
    selectedProviderModel,
    runSlashCommand,
    applyComposerMention,
    submitPrompt,
    submitProject,
    submitThread,
    worktreeFirstActionBlockedReason,
    evidenceRecordCount,
    worktreeSummary,
  };

  return (
    <HarnessStateProvider value={contextValue as any}>
      {children}
    </HarnessStateProvider>
  );
}
