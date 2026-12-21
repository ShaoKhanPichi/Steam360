"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import PublicProfileAchievements from "@/components/PublicProfileAchievements";

export default function ProfilePage() {
  const [requestedUser, setRequestedUser] = useState<string>("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const u = params.get("u")?.trim() ?? "";
    setRequestedUser(u);

    (async () => {
      const sb = createClient();
      const {
        data: { user },
      } = await sb.auth.getUser();

      if (u) {
        const { data } = await sb
          .from("profiles")
          .select("*")
          .ilike("username", u)
          .maybeSingle();

        if (!data) {
          setNotFound(true);
          setProfile(null);
        } else {
          setProfile(data as Profile);
          setIsOwnProfile(Boolean(user && user.id === data.id));
        }
        setLoading(false);
        return;
      }

      if (!user) {
        setProfile(null);
        setLoading(false);
        return;
      }

      const { data } = await sb
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      setProfile((data as Profile) ?? null);
      setIsOwnProfile(true);
      setLoading(false);
    })();
  }, []);

  async function handleSignOut() {
    await createClient().auth.signOut();
    setProfile(null);
    setIsOwnProfile(false);
  }

  if (loading) return <p className="text-sm text-slate-700">Loading profile...</p>;

  if (requestedUser && notFound) {
    return (
      <div className="space-y-6">
        <div className="panel panel-accent max-w-xl p-6">
          <h1 className="text-xl font-semibold text-slate-900">Player not found</h1>
          <p className="mt-1 text-sm text-slate-700">
            No profile matched &ldquo;{requestedUser}&rdquo;.
          </p>
          <div className="mt-4 flex gap-3">
            <Link href="/leaderboard" className="btn btn-silver">
              Back to Leaderboard
            </Link>
          </div>
        </div>
        <PublicProfileAchievements />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="panel panel-accent max-w-xl p-6">
        <h1 className="text-xl font-semibold text-slate-900">You are not signed in</h1>
        <p className="mt-1 text-sm text-slate-700">
          Sign in to see your ShaoScore and unlocked achievements.
        </p>
        <div className="mt-4 flex gap-3">
          <Link href="/dashboard" className="btn btn-green">
            Sign In
          </Link>
          <Link href="/register" className="btn btn-silver">
            Register
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="blade-title">Player Profile</h1>
      <div className="panel panel-accent space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="orb !h-14 !w-14 !text-base" aria-hidden="true">
              {profile.username.slice(0, 2).toUpperCase()}
            </span>
            <div>
              <h2 className="text-3xl font-light text-slate-900">{profile.username}</h2>
              <p className="text-xs text-slate-700">
                Joined {new Date(profile.created_at).toLocaleDateString()} |{" "}
                {profile.is_public ? "Public" : "Private"}
              </p>
            </div>
          </div>
          <div className="panel px-5 py-3 text-right">
            <div className="text-2xl font-bold text-emerald-700">{profile.gamerscore}SS</div>
            <div className="text-xs text-slate-700">Verified ShaoScore</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/leaderboard" className="btn btn-silver">
            View Leaderboard
          </Link>
          {isOwnProfile && (
            <button type="button" onClick={handleSignOut} className="btn btn-silver">
              Sign Out
            </button>
          )}
        </div>
      </div>
      <PublicProfileAchievements />
    </div>
  );
}
