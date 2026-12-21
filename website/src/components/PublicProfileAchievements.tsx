"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

function getSupabaseClient() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://oubiqnoarwojhhaaqlcd.supabase.co";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!key) return null;
  return createClient(url, key);
}

export default function PublicProfileAchievements() {
  const [username, setUsername] = useState<string>("");
  const [achievements, setAchievements] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const u = params.get("u")?.trim() ?? "";
    setUsername(u);

    if (!u) {
      setLoading(false);
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setError("Supabase anon key is not configured.");
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const { data: profile, error: pErr } = await supabase
          .from("profiles")
          .select("id, username")
          .ilike("username", u)
          .maybeSingle();

        if (pErr) throw pErr;
        if (!profile) {
          setError(`Player "${u}" not found.`);
          setLoading(false);
          return;
        }

        const { data: rows, error: aErr } = await supabase
          .from("user_achievements")
          .select("achievement_id")
          .eq("user_id", profile.id);

        if (aErr) throw aErr;
        setUsername(profile.username);
        setAchievements((rows ?? []).map((r) => String(r.achievement_id)));
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Failed to load achievements.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (!username) return null;

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 text-slate-900">
      <h1 className="text-2xl font-bold text-emerald-300">{username}&apos;s Achievements</h1>
      {loading && <p className="mt-3 text-slate-700">Loading unlocked achievements…</p>}
      {error && <p className="mt-3 text-red-400">{error}</p>}
      {!loading && !error && (
        <div className="mt-4">
          <p className="text-sm text-slate-700">
            Unlocked: <strong>{achievements.length}</strong>
          </p>
          {achievements.length === 0 ? (
            <p className="mt-3 text-slate-700">No achievements unlocked yet.</p>
          ) : (
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {achievements.map((id) => (
                <li
                  key={id}
                  className="rounded border border-emerald-500/40 bg-white/90 px-4 py-3 text-sm"
                >
                  <span className="font-semibold text-emerald-300">✓ </span>
                  {id}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

