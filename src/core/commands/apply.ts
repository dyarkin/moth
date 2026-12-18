import type { Command } from 'commander';
import { applyCompiled, type ApplyCompiledResult } from '@core/sync';
import {
  formatPath,
  printEmpty,
  printKeyValue,
  printList,
  printSection,
} from './output';

const TRUNCATED_TARGET_PATHS_LIMIT = 5;

type ApplyCommandOptions = {
  fullLog?: boolean;
};

export function registerApplyCommand(program: Command): void {
  program
    .command('apply')
    .description('Apply prepared root .compiled files to target paths')
    .option('--full-log', 'Print full lists of affected links')
    .action(async (options: ApplyCommandOptions) => {
      printApplyCompiledResult({
        result: await applyCompiled(),
        fullLog: options.fullLog,
      });
    });
}

export function printApplyCompiledResult({
  result,
  fullLog,
}: {
  result: ApplyCompiledResult;
  fullLog?: boolean;
}): void {
  printSection('Apply summary');
  printKeyValue({ label: 'Created links', value: result.createdLinksCount });
  printKeyValue({
    label: 'Removed obsolete links',
    value: result.removedObsoleteLinksCount,
  });
  printKeyValue({
    label: 'Already-correct links',
    value: result.alreadyCorrectLinksCount,
  });

  console.log();

  printTargetPathGroup({
    title: 'Already-correct links',
    targetPaths: result.alreadyCorrectTargetPaths,
    fullLog,
  });
  printTargetPathGroup({
    title: 'Created links',
    targetPaths: result.createdTargetPaths,
    fullLog,
  });
  printTargetPathGroup({
    title: 'Removed obsolete links',
    targetPaths: result.removedObsoleteTargetPaths,
    fullLog,
  });
}

function printTargetPathGroup({
  title,
  targetPaths,
  fullLog,
}: {
  title: string;
  targetPaths: string[];
  fullLog?: boolean;
}): void {
  printSection(title);

  if (targetPaths.length === 0) {
    printEmpty();
    return;
  }

  if (fullLog || targetPaths.length <= TRUNCATED_TARGET_PATHS_LIMIT) {
    printList(targetPaths.map(formatPath));
    return;
  }

  printList(targetPaths.slice(0, TRUNCATED_TARGET_PATHS_LIMIT).map(formatPath));
  printEmpty(
    `... ${targetPaths.length - TRUNCATED_TARGET_PATHS_LIMIT} more (re-run with --full-log for details)`,
  );
}
