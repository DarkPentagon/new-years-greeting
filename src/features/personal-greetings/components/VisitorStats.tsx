import { useEffect, useState } from "react";
import { Users, Eye, CalendarDays } from "lucide-react";
import { env } from "../../../config/env";

type Stats = { totalVisits: number; uniqueVisitors: number; visitorsToday: number };

function toFiniteNumber(value: unknown): number | null {
  const num = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  return Number.isFinite(num) ? num : null;
}

function normalizeStats(payload: unknown): Stats | null {
  if (typeof payload !== "object" || payload === null) return null;
  const record = payload as Record<string, unknown>;
  const totalVisits = toFiniteNumber(record.totalVisits ?? record.total_visits);
  const uniqueVisitors = toFiniteNumber(record.uniqueVisitors ?? record.unique_visitors);
  const visitorsToday = toFiniteNumber(record.visitorsToday ?? record.visitors_today);
  if (totalVisits === null || uniqueVisitors === null || visitorsToday === null) return null;
  return { totalVisits, uniqueVisitors, visitorsToday };
}

export function VisitorStats() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!env.greetingFunctionUrl) return;
        let visitorId = localStorage.getItem("nyw2027_visitor_id");
        if (!visitorId) {
          visitorId = crypto.randomUUID();
          localStorage.setItem("nyw2027_visitor_id", visitorId);
        }
        const endpoint = env.greetingFunctionUrl.replace(
          "/personal-new-year-greeting-preview",
          "/new-year-visitor-analytics"
        );
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(env.supabaseAnonKey ? { apikey: env.supabaseAnonKey } : {}),
          },
          body: JSON.stringify({ visitorId }),
        });
        if (!response.ok) throw new Error("Unable to load visitor statistics.");
        const result = normalizeStats(await response.json());
        if (active && result) setStats(result);
      } catch {
        // Keep the visitor counter unobtrusive if analytics are unavailable.
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  if (!stats) return null;
  return (
    <div aria-label="Website visitor statistics" style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:"10px",marginTop:"16px",padding:"14px",border:"1px solid rgba(220,195,135,.22)",borderRadius:"16px",background:"rgba(8,20,37,.48)",textAlign:"center"}}>
      <div style={{display:"grid",justifyItems:"center",gap:"5px",fontSize:"12px",color:"var(--muted,#aeb8c8)"}}><Eye size={16}/><strong style={{fontSize:"18px",color:"var(--gold,#e7ce91)"}}>{stats.totalVisits.toLocaleString()}</strong><span>Total visits</span></div>
      <div style={{display:"grid",justifyItems:"center",gap:"5px",fontSize:"12px",color:"var(--muted,#aeb8c8)"}}><Users size={16}/><strong style={{fontSize:"18px",color:"var(--gold,#e7ce91)"}}>{stats.uniqueVisitors.toLocaleString()}</strong><span>Unique visitors</span></div>
      <div style={{display:"grid",justifyItems:"center",gap:"5px",fontSize:"12px",color:"var(--muted,#aeb8c8)"}}><CalendarDays size={16}/><strong style={{fontSize:"18px",color:"var(--gold,#e7ce91)"}}>{stats.visitorsToday.toLocaleString()}</strong><span>New today</span></div>
    </div>
  );
}
