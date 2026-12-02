import { unstable_cache } from "next/cache";
import { createSupabaseAdminClient } from "../supabase-admin";

// How many plans went out to real customers in the last 30 days, for the
// proof line on the planner page. Our own test requests are left out, by the
// same email rule the PM's cost reports use. Read at most once an hour, so a
// busy ad does not turn into a database read per visitor, and null on any
// failure so the page simply leaves the line out.

const looksLikeOurTest = /memories|test|example\.com|mythical/i;

const recentPlanCount = unstable_cache(async (): Promise<number | null> => {
  try {
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const { data, error } = await createSupabaseAdminClient()
      .from("proposals")
      .select("customer_email")
      .gte("sent_at", since);
    if (error || !data) return null;
    return data.filter((row) => !looksLikeOurTest.test(String(row.customer_email ?? ""))).length;
  } catch {
    return null;
  }
}, ["recent-plan-count"], { revalidate: 3600 });

// Below ten the number would read as small rather than as proof, so the
// page shows nothing instead.
export async function planProof(): Promise<number | null> {
  const count = await recentPlanCount();
  return count !== null && count >= 10 ? count : null;
}
