import type { Command } from 'commander';
import { printApplyCompiledResult } from '@core/commands/apply';
import { printSkippedPaths } from '@core/commands/compile';
import { applyCompiled, combineModulesCompiled } from '@core/sync';
import { formatName, formatPath, printSuccess } from './output';

type SyncCommandOptions = {
  prepareOnly?: boolean;
  compile: boolean;
};

export function registerSyncCommand(program: Command): void {
  program
    .command('sync')
    .description('Sync compiled config files')
    .option('--prepare-only', 'Only prepare root .compiled directory')
    .option('--no-compile', 'Do not recompile modules before preparing')
    .action(async (options: SyncCommandOptions) => {
      const { compiledDirPath, compiledModules } = await combineModulesCompiled(
        {
          // Commander negated flags: default is `true`; passing `--no-compile` sets it to `false`.
          shouldCompile: options.compile,
        },
      );

      for (const compiledModule of compiledModules) {
        if (compiledModule.skippedPaths.length === 0) {
          continue;
        }

        printSuccess(`Module compiled: ${formatName(compiledModule.name)}`);
        printSkippedPaths(compiledModule.skippedPaths);
      }

      if (options.prepareOnly) {
        printSuccess(`Sync prepared: ${formatPath(compiledDirPath)}`);
        return;
      }

      printApplyCompiledResult(await applyCompiled());
    });
}
