import { MODULE_COMPILED_DIR_NAME } from './consts';
import { readModuleManifest } from './module-manifest';
import { readModuleTemplatesTree } from './read-module-templates-tree';
import { readModuleVariables } from './read-module-variables';
import { readModuleSnippets } from '@core/snippets';
import {
  compileTemplatesTreeItems,
  filterTemplatesTreeItems,
  writeTemplatesTreeToDir,
} from '@core/templates';
import { removePath } from '@lib/util';
import { resolveMothPath } from '@shared/moth-dir';

export async function compileModule(
  moduleName: string,
): Promise<{ compiledDirPath: string; skippedPaths: string[] }> {
  const templatesTree = await readModuleTemplatesTree(moduleName);
  const moduleManifest = await readModuleManifest({ moduleName });
  const moduleVariables = await readModuleVariables(moduleName);
  const moduleSnippets = await readModuleSnippets(moduleName);
  const enabledTemplatesTree = filterTemplatesTreeItems({
    items: templatesTree,
    templatesConfig: moduleManifest.templates,
    varSet: moduleVariables,
    moduleName,
  });
  const compiledTemplatesTree = compileTemplatesTreeItems({
    items: enabledTemplatesTree.items,
    varSet: moduleVariables,
    snippets: moduleSnippets,
  });
  const compiledDirPath = resolveMothPath(moduleName, MODULE_COMPILED_DIR_NAME);

  await removePath(compiledDirPath);
  await writeTemplatesTreeToDir({
    targetDirPath: compiledDirPath,
    items: compiledTemplatesTree,
    createDirsIfMissing: true,
  });

  return { compiledDirPath, skippedPaths: enabledTemplatesTree.skippedPaths };
}
