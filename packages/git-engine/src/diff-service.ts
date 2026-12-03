import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { GitEngine } from './git.js';

const execFileAsync = promisify(execFile);

export interface FileChange {
  path: string;
  status: 'added' | 'modified' | 'deleted' | 'renamed';
  additions: number;
  deletions: number;
  isHighRisk: boolean;
}

export interface WorktreeDiff {
  worktreeId: string;
  changes: FileChange[];
  totalAdditions: number;
  totalDeletions: number;
}

/**
 * GitDiffService
 *
 * Computes real git diffs and detects high-risk changes.
 */
export class GitDiffService {
  constructor(private gitEngine: GitEngine) {}

  /**
   * Repositories do not all call their default branch 'main'. Resolve the
   * base ref a lane should be compared against: origin/HEAD when it exists,
   * then main, then master, then whatever the worktree's own branch is.
   */
  private async resolveBaseRef(worktreePath: string, requested?: string): Promise<string> {
    if (requested) return requested;
    for (const candidate of ['origin/HEAD', 'main', 'master']) {
      try {
        await execFileAsync('git', ['rev-parse', '--verify', candidate], { cwd: worktreePath });
        return candidate;
      } catch {
        // keep looking
      }
    }
    return 'HEAD';
  }

  /**
   * Get all changes in a worktree compared to the main project branch.
   */
  async getWorktreeDiff(worktreePath: string, baseRef?: string): Promise<WorktreeDiff> {
    const base = await this.resolveBaseRef(worktreePath, baseRef);
    // 1. Get stats for all changed files
    const { stdout } = await execFileAsync('git', ['diff', '--numstat', base], {
      cwd: worktreePath,
    });

    const lines = stdout.trim().split('\n').filter(Boolean);
    const changes: FileChange[] = [];
    let totalAdditions = 0;
    let totalDeletions = 0;

    for (const line of lines) {
      const [add, del, filePath] = line.split('\t');
      const additions = parseInt(add, 10) || 0;
      const deletions = parseInt(del, 10) || 0;

      const status = await this.getFileStatus(worktreePath, filePath);
      const isHighRisk = this.checkRisk(filePath);

      changes.push({
        path: filePath,
        status,
        additions,
        deletions,
        isHighRisk,
      });

      totalAdditions += additions;
      totalDeletions += deletions;
    }

    // git diff says nothing about files the lane created — they are
    // untracked, and for a lane they are often the whole point.
    const { stdout: untrackedOut } = await execFileAsync(
      'git',
      ['ls-files', '--others', '--exclude-standard'],
      { cwd: worktreePath }
    );
    for (const filePath of untrackedOut.trim().split('\n').filter(Boolean)) {
      if (changes.some((c) => c.path === filePath)) continue;
      let size = 0;
      try {
        const { size: fileSize } = await import('node:fs').then((fs) =>
          fs.promises.stat(`${worktreePath}/${filePath}`)
        );
        size = fileSize;
      } catch {
        // file may have been deleted already
      }
      const approxLines = size > 0 ? Math.max(1, Math.round(size / 40)) : 0;
      changes.push({
        path: filePath,
        status: 'added',
        additions: approxLines,
        deletions: 0,
        isHighRisk: this.checkRisk(filePath),
      });
      totalAdditions += approxLines;
    }

    return {
      worktreeId: worktreePath.split('/').pop() || 'unknown',
      changes,
      totalAdditions,
      totalDeletions,
    };
  }

  /**
   * Get unified diff for a specific file.
   */
  async getFileDiff(worktreePath: string, filePath: string, baseRef = 'main'): Promise<string> {
    try {
      const { stdout } = await execFileAsync('git', ['diff', baseRef, '--', filePath], {
        cwd: worktreePath,
      });
      return stdout;
    } catch {
      return '';
    }
  }

  async getRollbackPatch(worktreePath: string, baseRef?: string): Promise<string> {
    const resolvedBase = await this.resolveBaseRef(worktreePath, baseRef);
    const { stdout } = await execFileAsync('git', ['diff', '--binary', '-R', resolvedBase], {
      cwd: worktreePath,
      maxBuffer: 20 * 1024 * 1024,
    });
    return stdout;
  }

  private async getFileStatus(cwd: string, filePath: string): Promise<FileChange['status']> {
    const { stdout } = await execFileAsync('git', ['status', '--porcelain', filePath], { cwd });
    const code = stdout.trim().slice(0, 2);

    if (code.includes('A')) return 'added';
    if (code.includes('D')) return 'deleted';
    if (code.includes('R')) return 'renamed';
    return 'modified';
  }

  private checkRisk(filePath: string): boolean {
    const highRiskPatterns = [
      'package.json',
      'package-lock.json',
      'pnpm-lock.yaml',
      '.env',
      'migrations/',
      'infra/',
      'deployment/',
      '.doorway/',
    ];
    return highRiskPatterns.some((p) => filePath.includes(p));
  }
}
