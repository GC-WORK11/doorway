import React, { type ReactNode, useState } from 'react';
import { HeaderBar } from './HeaderBar';
import { ChatThread } from './ChatThread';
import { ComposerInput } from './ComposerInput';
import { CommandPalette } from './CommandPalette';
import { useHarnessState } from './HarnessContext';
import { ActiveWorktreeCapsule } from './chat-widgets';
import { AnimatePresence } from 'framer-motion';
import { WorkspaceChrome } from './WorkspaceChrome';

interface AppShellProps {
  children?: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const {
    showCommands,
    setShowCommands,
    runSlashCommand,
    worktrees,
    selectedWorktreePath,
    worktreeAssessments,
  } = useHarnessState();

  return (
    <div className="app-shell" data-theme="light">
      <WorkspaceChrome />

      <div className="app-main-content">
        {/* The lanes dock outside the scroll: watching parallel work is the
            product, so the lanes hold their post above the viewport no
            matter how deep the transcript runs. */}
        <ActiveWorktreeCapsule
          worktrees={worktrees}
          selectedWorktreePath={selectedWorktreePath}
          worktreeAssessments={worktreeAssessments}
        />
        <main className="chat-viewport">
          <ChatThread />
        </main>
        <ComposerInput />
      </div>

      <AnimatePresence>
        {showCommands && (
          <CommandPalette
            open={showCommands}
            onClose={() => setShowCommands(false)}
            onRunCommand={runSlashCommand}
          />
        )}
      </AnimatePresence>
      {children}
    </div>
  );
}
