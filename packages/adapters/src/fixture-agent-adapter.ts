/**
 * Fixture Agent Adapter
 *
 * Adapter for the deterministic fixture agent used in testing.
 * This adapter launches the @doorway/fixture-agent package.
 */

import { join, dirname } from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { AgentEvent, IAgentAdapter, LaunchContext, LaunchSpec } from './types.js';

export class FixtureAgentAdapter implements IAgentAdapter {
  readonly provider = 'fixture-agent';
  readonly name = 'Fixture Agent';

  readonly manifest = {
    id: 'fixture-agent-local',
    name: 'Fixture Agent',
    provider: 'fixture-agent',
    runtimeMode: 'Local Agent' as const,
    executionSurface: 'embedded_pty' as const,
    credentialMode: 'local_only' as const,
  };

  async buildLaunch(context: LaunchContext): Promise<LaunchSpec> {
    // The desktop main process is bundled to CJS, where import.meta.url is
    // undefined — so search the candidate locations a dev checkout can be
    // launched from, first hit wins.
    const rel = join('examples', 'fixture-agent', 'dist', 'index.js');
    const candidates: string[] = [];
    try {
      if (import.meta?.url) {
        candidates.push(join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', rel));
      }
    } catch {
      // bundled CJS: no import.meta
    }
    candidates.push(join(process.cwd(), rel));
    candidates.push(join(process.cwd(), '..', '..', rel));
    candidates.push(join(process.cwd(), '..', '..', '..', rel));
    const scriptPath = candidates.find((c) => existsSync(c));
    if (!scriptPath) {
      throw new Error(
        'fixture-agent build output not found — run the fixture-agent build first ' +
          `(looked in: ${candidates.join(', ')})`
      );
    }
    const prompt =
      context.prompt ??
      context.args?.find((a) => a.startsWith('--prompt='))?.split('=')[1] ??
      'default task';

    // The prompt travels in the environment, not in argv: the compiled
    // prompt is multi-line project memory and user text, and shell
    // serialization of it is injection by accident — PowerShell once
    // executed AGENTS.md as commands because a quote ended the string.
    return {
      command: 'node',
      // --edit gives the lane a real, deterministic file change in the
      // worktree — the diff stream and merge flow then have honest content.
      args: [scriptPath, '--edit', 'fixture-output.txt'],
      cwd: context.cwd,
      env: { ...(context.env ?? {}), DOORWAY_PROMPT: prompt },
    };
  }

  onEvent(_callback: (event: AgentEvent) => void): () => void {
    return () => {
      return;
    };
  }
}

/**
 * Create the fixture agent adapter.
 */
export function createFixtureAgentAdapter(): FixtureAgentAdapter {
  return new FixtureAgentAdapter();
}
