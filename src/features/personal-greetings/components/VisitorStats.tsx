import { useEffect, useState } from "react";
import { Users, Eye, CalendarDays } from "lucide-react";
import { env } from "../../config/env";

type Stats = { totalVisits: number; uniqueVisitors: number; visitorsToday: number };

export function VisitorStats() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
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
        const result = (await response.json()) as Stats;
        if (active) setStats(result);
      } catch {
        // Keep the visitor counter unobtrusive if analytics are unavailable.
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  if (!stats) return null;
  return (
    <div className="visitor-stats" aria-label="Website visitor statistics">
      <div className="visitor-stat"><Eye size={16}/><strong>{stats.totalVisits.toLocaleString()}</strong><span>Total visits</span></div>
      <div className="visitor-stat"><Users size={16}/><strong>{stats.uniqueVisitors.toLocaleString()}</strong><span>Unique visitors</span></div>
      <div className="visitor-stat"><CalendarDays size={16}/><strong>{stats.visitorsToday.toLocaleString()}</strong><span>Today</span></div>
    </div>
  );
}
