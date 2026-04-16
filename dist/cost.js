import { appendFileSync } from 'fs';
/**
 * Log a cost entry. Backend selected by config.
 * Fire-and-forget: never blocks or throws on the calling path.
 */
export function logCost(entry, config) {
    const backend = config.cost?.backend ?? 'jsonl';
    try {
        switch (backend) {
            case 'jsonl':
                logToJsonl(entry, config.cost?.jsonl_path ?? './costs.jsonl');
                break;
            case 'postgres':
                logToPostgres(entry).catch(() => { });
                break;
            case 'axiom':
                logToAxiom(entry).catch(() => { });
                break;
        }
    }
    catch {
        // Cost logging must never break the completion path.
    }
}
function logToJsonl(entry, path) {
    appendFileSync(path, JSON.stringify(entry) + '\n');
}
async function logToPostgres(entry) {
    // @vercel/postgres is optional -- only available in Vercel deployments
    const mod = await import(/* webpackIgnore: true */ '@vercel/postgres');
    const { sql } = mod;
    await sql `
    INSERT INTO llm_costs (timestamp, feature, repo, model, provider, input_tokens, output_tokens, latency_ms)
    VALUES (${entry.timestamp}, ${entry.feature}, ${entry.repo}, ${entry.model},
            ${entry.provider}, ${entry.input_tokens}, ${entry.output_tokens}, ${entry.latency_ms})
  `;
}
async function logToAxiom(entry) {
    const token = process.env.AXIOM_TOKEN;
    const orgId = process.env.AXIOM_ORG_ID;
    if (!token || !orgId)
        return;
    await fetch('https://api.axiom.co/v1/datasets/llm-costs/ingest', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            'X-Axiom-Org-Id': orgId,
        },
        body: JSON.stringify([{ _time: entry.timestamp, ...entry }]),
    });
}
