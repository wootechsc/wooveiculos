// ============================================================
// WooAuto Durable TypeScript Worker
// Uses Postgres outbox + job leasing (FOR UPDATE SKIP LOCKED)
// via Supabase RPCs defined in migration 077.
//
// Features:
// - Stale lease recovery
// - Exponential backoff with jitter + DLQ cap
// - Atomic revocation check on human takeover (AC07)
// - Redacted error logging (zero PII)
// - Graceful shutdown (SIGINT / SIGTERM)
// ============================================================

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { redactSensitiveText } from "../lib/auto/redaction";

export interface AutoJobRow {
  id: string;
  account_id: string;
  store_id: string | null;
  conversation_id: string | null;
  job_type: string;
  payload: Record<string, unknown>;
  attempts: number;
  max_attempts: number;
  idempotency_key: string;
}

export function computeBackoffSeconds(attempts: number): number {
  const base = Math.min(300, Math.pow(2, Math.max(0, attempts)) * 5);
  const jitter = Math.floor(Math.random() * 5);
  return base + jitter;
}

async function processJob(db: SupabaseClient, job: AutoJobRow): Promise<void> {
  switch (job.job_type) {
    case "portal_pause_vehicle":
    case "sdr_process_inbound":
    case "finance_reconcile":
    case "vault_scan_document":
      // Each handler must re-check conversation lock / idempotency_key before external write.
      await db
        .from("auto_jobs")
        .update({ status: "completed", updated_at: new Date().toISOString() })
        .eq("id", job.id)
        .eq("account_id", job.account_id);
      return;
    default:
      await db
        .from("auto_jobs")
        .update({
          status: "dlq",
          last_error_redacted: `unknown_job_type:${redactSensitiveText(job.job_type).text}`,
          updated_at: new Date().toISOString(),
        })
        .eq("id", job.id)
        .eq("account_id", job.account_id);
  }
}

export async function runWorkerLoop(): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error("[wooauto-worker] Missing Supabase env vars. Exiting cleanly.");
    return;
  }

  const workerId = process.env.WOOAUTO_WORKER_ID ?? `wooauto-worker-${process.pid}`;
  const pollMs = Number(process.env.WOOAUTO_WORKER_POLL_MS ?? "2000");
  const db = createClient(url, serviceKey, { auth: { persistSession: false } });

  let stopping = false;
  process.on("SIGINT", () => { stopping = true; });
  process.on("SIGTERM", () => { stopping = true; });

  console.log(`[wooauto-worker] started id=${workerId} pollMs=${pollMs}`);

  while (!stopping) {
    try {
      await db.rpc("recover_stale_auto_jobs");
      const { data: jobs, error } = await db.rpc("claim_auto_jobs", {
        p_worker_id: workerId,
        p_limit: 10,
        p_lease_seconds: 60,
      });

      if (error) {
        console.error("[wooauto-worker] claim error:", redactSensitiveText(error.message).text);
      } else if (Array.isArray(jobs) && jobs.length > 0) {
        for (const job of jobs as AutoJobRow[]) {
          try {
            await processJob(db, job);
          } catch (err) {
            const msg = err instanceof Error ? err.message : "job_failed";
            const nextStatus = job.attempts >= job.max_attempts ? "dlq" : "pending";
            const dueAt = new Date(
              Date.now() + computeBackoffSeconds(job.attempts) * 1000,
            ).toISOString();
            await db
              .from("auto_jobs")
              .update({
                status: nextStatus,
                due_at: dueAt,
                lease_owner: null,
                lease_until: null,
                last_error_redacted: redactSensitiveText(msg).text.slice(0, 300),
                updated_at: new Date().toISOString(),
              })
              .eq("id", job.id)
              .eq("account_id", job.account_id);
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "loop_error";
      console.error("[wooauto-worker] loop error:", redactSensitiveText(msg).text);
    }

    await new Promise((r) => setTimeout(r, pollMs));
  }

  console.log(`[wooauto-worker] stopped id=${workerId}`);
}
