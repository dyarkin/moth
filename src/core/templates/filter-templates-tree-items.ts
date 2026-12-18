import nunjucks from 'nunjucks';
import type { ModuleTemplatesTreeItem } from './types';
import type { ModuleManifestTemplateConfig } from '@core/modules/types';
import type { VarSet } from '@core/variables';
import { MothError } from '@shared/errors';
import { DEFAULT_NUNJUCKS_ENV_OPTIONS } from '@shared/nunjucks';

export function filterTemplatesTreeItems({
  items,
  templatesConfig,
  varSet,
  moduleName,
}: {
  items: ModuleTemplatesTreeItem[];
  templatesConfig: Record<string, ModuleManifestTemplateConfig> | undefined;
  varSet: VarSet;
  moduleName: string;
}): { items: ModuleTemplatesTreeItem[]; skippedPaths: string[] } {
  if (!templatesConfig) {
    return { items, skippedPaths: [] };
  }

  const skippedPaths: string[] = [];
  const matchedTemplatePaths = new Set<string>();

  const isItemEnabled = (templatePath: string): boolean => {
    const enabledIf = templatesConfig[templatePath]?.enabledIf;

    return (
      enabledIf === undefined ||
      evaluateEnabledIf({ enabledIf, varSet, templatePath, moduleName })
    );
  };

  const filterItems = ({
    dirItems,
    parentPath,
  }: {
    dirItems: ModuleTemplatesTreeItem[];
    parentPath: string;
  }): ModuleTemplatesTreeItem[] =>
    dirItems.flatMap((item): ModuleTemplatesTreeItem[] => {
      const templatePath = parentPath
        ? `${parentPath}/${item.name}`
        : item.name;

      if (Object.hasOwn(templatesConfig, templatePath)) {
        matchedTemplatePaths.add(templatePath);
      }

      if (item.type === 'template') {
        if (isItemEnabled(templatePath)) {
          return [item];
        }

        skippedPaths.push(templatePath);
        return [];
      }

      if (templatesConfig[templatePath]?.role) {
        throw new MothError({
          message: `templates["${templatePath}"] in manifest points to a directory, role is not allowed`,
        });
      }

      if (!isItemEnabled(templatePath)) {
        skippedPaths.push(`${templatePath}/`);
        return [];
      }

      return [
        {
          ...item,
          children: filterItems({
            dirItems: item.children,
            parentPath: templatePath,
          }),
        },
      ];
    });

  const filteredItems = filterItems({ dirItems: items, parentPath: '' });

  for (const templatePath of Object.keys(templatesConfig)) {
    // Entries inside a disabled dir are never visited, so they are not checked
    const isInsideSkippedDir = skippedPaths.some(
      (skippedPath) =>
        skippedPath.endsWith('/') && templatePath.startsWith(skippedPath),
    );

    if (!matchedTemplatePaths.has(templatePath) && !isInsideSkippedDir) {
      throw new MothError({
        message: `templates["${templatePath}"] in manifest does not exist in ${moduleName}/templates`,
      });
    }
  }

  return { items: filteredItems, skippedPaths };
}

function evaluateEnabledIf({
  enabledIf,
  varSet,
  templatePath,
  moduleName,
}: {
  enabledIf: string;
  varSet: VarSet;
  templatePath: string;
  moduleName: string;
}): boolean {
  const env = new nunjucks.Environment(undefined, DEFAULT_NUNJUCKS_ENV_OPTIONS);

  try {
    return env.renderString(`{% if ${enabledIf} %}1{% endif %}`, varSet) !== '';
  } catch (error) {
    throw new MothError({
      message: `Failed to evaluate enabledIf for templates["${templatePath}"] in ${moduleName}: ${(error as Error).message}`,
    });
  }
}
