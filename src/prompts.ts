import { readFileSync, existsSync } from 'fs';
import { resolve, join } from 'path';

/**
 * Load a prompt file by ID (e.g. "circuit.intent-detection").
 * Looks in the consuming repo's prompts/ directory.
 * Substitutes {variable} placeholders with provided values.
 */
export function loadPrompt(
  id: string,
  vars?: Record<string, string>,
  promptsDir?: string,
): string {
  const dir = promptsDir ?? resolve(process.cwd(), 'prompts');
  const parts = id.split('.');
  const filePath = join(dir, ...parts.slice(0, -1), parts[parts.length - 1] + '.md');

  if (!existsSync(filePath)) {
    throw new Error(`Prompt file not found: ${filePath} (id: "${id}")`);
  }

  let content = readFileSync(filePath, 'utf-8');

  // Strip YAML frontmatter
  if (content.startsWith('---')) {
    const endIndex = content.indexOf('---', 3);
    if (endIndex !== -1) {
      content = content.slice(endIndex + 3).trim();
    }
  }

  // Substitute variables
  if (vars) {
    for (const [key, value] of Object.entries(vars)) {
      content = content.replaceAll(`{${key}}`, value);
    }
  }

  return content;
}
