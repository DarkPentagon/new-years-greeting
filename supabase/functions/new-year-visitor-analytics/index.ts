import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "GET" && req.method !== "POST") return response({ error: "Method not allowed." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    if (!url || !keys.default) throw new Error("Visitor analytics is not configured.");
    const db = createClient(url, keys.default, { auth: { persistSession: false, autoRefreshToken: false } });

    if (req.method === "POST") {
      const { visitorId } = await req.json();
      if (typeof visitorId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitorId)) {
        return response({ error: "A valid anonymous visitor ID is required." }, 400);
      }
      const { data: existing, error: readError } = await db.from("new_year_visitor_stats")
        .select("visitor_id,last_counted_at,total_visits").eq("visitor_id", visitorId).maybeSingle();
      if (readError) throw readError;
      const now = new Date();
      const shouldCount = !existing || now.getTime() - new Date(existing.last_counted_at).getTime() >= 30 * 60 * 1000;
      if (!existing) {
        const { error } = await db.from("new_year_visitor_stats").insert({ visitor_id: visitorId });
        if (error) throw error;
      } else {
        const update: Record<string, unknown> = { last_seen_at: now.toISOString() };
        if (shouldCount) {
          update.last_counted_at = now.toISOString();
          update.total_visits = Number(existing.total_visits) + 1;
        }
        const { error } = await db.from("new_year_visitor_stats").update(update).eq("visitor_id", visitorId);
        if (error) throw error;
      }
    }

    const manilaMidnight = new Date(Date.now() + 8 * 60 * 60 * 1000);
    manilaMidnight.setUTCHours(0, 0, 0, 0);
    const today = new Date(manilaMidnight.getTime() - 8 * 60 * 60 * 1000);
    const [{ count: uniqueVisitors, error: uniqueError }, { data: rows, error: visitsError }, { count: visitorsToday, error: todayError }] = await Promise.all([
      db.from("new_year_visitor_stats").select("*", { count: "exact", head: true }),
      db.from("new_year_visitor_stats").select("total_visits"),
      db.from("new_year_visitor_stats").select("*", { count: "exact", head: true }).gte("first_seen_at", today.toISOString()),
    ]);
    if (uniqueError || visitsError || todayError) throw uniqueError ?? visitsError ?? todayError;
    const totalVisits = (rows ?? []).reduce((sum, row) => sum + Number(row.total_visits ?? 0), 0);
    return response({ totalVisits, uniqueVisitors: uniqueVisitors ?? 0, visitorsToday: visitorsToday ?? 0 });
  } catch (error) {
    console.error("New Year visitor analytics failed:", error);
    return response({ error: "Visitor statistics are temporarily unavailable." }, 500);
  }
});
