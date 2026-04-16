/**
 * Load a prompt file by ID (e.g. "circuit.intent-detection").
 * Looks in the consuming repo's prompts/ directory.
 * Substitutes {variable} placeholders with provided values.
 */
export declare function loadPrompt(id: string, vars?: Record<string, string>, promptsDir?: string): string;
