/**
 * Fixture Agent Adapter
 *
 * Adapter for the deterministic fixture agent used in testing.
 * This adapter launches the @doorway/fixture-agent package.
 */

import { join, dirname } from 'node:path';
<<<<<<< HEAD
import { existsSync } from 'node:fs';
=======
>>>>>>> 88e81b04fba6c7a7c112bd9041ffab1c0402a590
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
<<<<<<< HEAD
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
=======
    // Resolve from this package's location — the main process cwd is wherever the user launched from.
    const here = dirname(fileURLToPath(import.meta.url));
    const scriptPath = join(here, '..', '..', '..', 'examples', 'fixture-agent', 'dist', 'index.js');
>>>>>>> 88e81b04fba6c7a7c112bd9041ffab1c0402a590
    const prompt =
      context.args?.find((a) => a.startsWith('--prompt='))?.split('=')[1] ?? 'default task';

    return {
      command: 'node',
      args: [scriptPath, '--prompt', prompt],
      cwd: context.cwd,
      env: context.env ?? {},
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
