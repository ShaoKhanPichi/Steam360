'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { getCoverUrl, withBasePath } from '@/lib/assets';
import { createClient } from '@/lib/supabase/client';
import {
  getAchievementsForGame,
  getGameBySlug,
  type AchievementItem,
} from '@/lib/supabase/queries';
import type { Game } from '@/lib/types';

const filters = ['all', 'easy', 'medium', 'hard', 'unrated'] as const;

export default function GameDetailClient({ slug }: { slug: string }) {
  const [game, setGame] = useState<Game | null>(null);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const [userId, setUserId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string>('all');
  const [showSecrets, setShowSecrets] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [coverFailed, setCoverFailed] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      const foundGame = await getGameBySlug(slug);
      if (!active) return;

      setGame(foundGame);

      if (foundGame) {
        const list = await getAchievementsForGame(foundGame.id);
        if (!active) return;
        setAchievements(list);

        const sb = createClient();
        const { data: { user } } = await sb.auth.getUser();
        if (!active) return;

        setUserId(user?.id ?? null);

        if (user && list.length > 0) {
          const { data } = await sb
            .from('achievement_unlocks')
            .select('achievement_id')
            .eq('user_id', user.id)
            .in('achievement_id', list.map((a) => a.id));

          if (!active) return;
          setUnlockedIds(new Set(
            (data ?? []).map((row: { achievement_id: string }) => row.achievement_id)
          ));
        }
      }

      if (active) setLoading(false);
    }

    void load();
    return () => { active = false; };
  }, [slug]);

  async function handleUnlock(id: string) {
    setStatusMessage(null);

    if (!userId) {
      setStatusMessage('Sign in to your Steam360 account to view your achievement progress.');
      return;
    }

    if (unlockedIds.has(id) || busyId) return;

    setBusyId(id);
    const sb = createClient();

    const { error } = await sb.from('achievement_unlocks').insert({
      user_id: userId,
      achievement_id: id,
    });

    if (error) {
      setStatusMessage(error.message);
    } else {
      setUnlockedIds((previous) => new Set([...previous, id]));
    }

    setBusyId(null);
  }

  const visibleAchievements = useMemo(() => {
    return achievements.filter((achievement) => {
      const unlocked = unlockedIds.has(achievement.id);
      const secretHidden = achievement.is_hidden && !unlocked && !showSecrets;
      const matchesSearch = secretHidden
        ? 'secret achievement'.includes(search.toLowerCase())
        : `${achievement.title} ${achievement.description}`.toLowerCase()
            .includes(search.toLowerCase());
      const matchesFilter = filter === 'all' ||
        achievement.difficulty.toLowerCase() === filter;

      return matchesSearch && matchesFilter;
    });
  }, [achievements, unlockedIds, search, filter, showSecrets]);

  const totalScore = achievements.reduce((sum, a) => sum + (a.gamerscore || 0), 0);
  const unlockedScore = achievements
    .filter((a) => unlockedIds.has(a.id))
    .reduce((sum, a) => sum + (a.gamerscore || 0), 0);
  const percent = totalScore > 0
    ? Math.round((unlockedScore / totalScore) * 100)
    : 0;

  if (loading) {
    return <p className="text-sm text-[var(--color-muted)]">Loading achievements...</p>;
  }

  if (!game) {
    return (
      <div className="panel p-6">
        <p>Game not found: {slug}</p>
        <Link href="/games" className="btn btn-green mt-4">Back to Games</Link>
      </div>
    );
  }

  const cover = !coverFailed ? getCoverUrl(game) : null;
  const patch = game.patch_url?.trim() || game.patch_manifest_url?.trim() || '';
  const patchHref = patch ? withBasePath(patch) : null;

  return (
    <div className="space-y-6">
      <section className="panel panel-accent overflow-hidden">
        <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-[180px_1fr]">
          <div className="cover-frame relative mx-auto aspect-[3/4] w-full max-w-[180px] overflow-hidden rounded">
            {cover ? (
              <img
                src={cover}
                alt={`${game.title} cover`}
                onError={() => setCoverFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="cover-fallback flex h-full items-center justify-center p-4 text-center font-bold">
                {game.title}
              </div>
            )}
            <div className="cover-gloss" />
          </div>

          <div className="flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-[var(--color-xgreen-bright)]">
                Steam360 Game Profile
              </p>
              <h1 className="blade-title mt-2">{game.title}</h1>
              <p className="mt-2 text-sm text-[var(--color-muted)]">{game.description}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="pill">{game.compatibility_status}</span>
                <span className="pill">Integration v{game.integration_version}</span>
                {game.steam_app_id && <span className="pill">Steam AppID {game.steam_app_id}</span>}
              </div>
            </div>

            <div>
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
                    Achievement progress
                  </p>
                  <p className="mt-1 text-2xl font-black text-[var(--color-xgreen-bright)]">
                    {unlockedScore} <span className="text-sm">/ {totalScore} SS</span>
                  </p>
                </div>
                <p className="text-2xl font-black text-white">{percent}%</p>
              </div>
              <div
                className="mt-3 h-3 overflow-hidden rounded-full border border-white/10 bg-black/60"
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Achievement completion"
              >
                <div
                  className="h-full rounded-full bg-[var(--color-xgreen-bright)] shadow-[0_0_14px_var(--color-xgreen-bright)] transition-all duration-500"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-[var(--color-muted)]">
                {unlockedIds.size} of {achievements.length} achievements unlocked
              </p>
            </div>

            {patchHref ? (
              <div>
                <a href={patchHref} download className="btn btn-green">
                  Download EXE Patch {game.patch_version ? `(v${game.patch_version})` : ''}
                </a>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {statusMessage && (
        <div className="panel px-4 py-3 text-sm text-[var(--color-silver)]">
          {statusMessage}
        </div>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-xgreen-bright)]">
              Challenge collection
            </p>
            <h2 className="text-2xl font-black text-white">Achievements</h2>
          </div>
          <span className="pill">{achievements.length} TOTAL</span>
        </div>

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search achievements..."
          aria-label="Search achievements"
          className="field w-full"
        />

        <div className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded border px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                filter === item
                  ? 'border-[var(--color-xgreen-bright)] bg-[var(--color-xgreen-bright)] text-black'
                  : 'border-white/10 bg-black/30 text-[var(--color-muted)] hover:border-white/30 hover:text-white'
              }`}
            >
              {item}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowSecrets((value) => !value)}
            className="rounded border border-white/10 bg-black/30 px-4 py-2 text-xs font-bold text-[var(--color-muted)] hover:text-white"
          >
            {showSecrets ? 'Hide secrets' : 'Reveal secrets'}
          </button>
        </div>

        {achievements.length === 0 ? (
          <div className="panel p-6 text-sm text-[var(--color-muted)]">
            No achievements have been added to this game yet.
          </div>
        ) : visibleAchievements.length === 0 ? (
          <div className="panel p-6 text-sm text-[var(--color-muted)]">
            No achievements match your search or filter.
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {visibleAchievements.map((achievement) => {
              const unlocked = unlockedIds.has(achievement.id);
              const busy = busyId === achievement.id;
              const secret = achievement.is_hidden && !unlocked && !showSecrets;

              return (
                <button
                  key={achievement.id}
                  type="button"
                  onClick={() => handleUnlock(achievement.id)}
                  disabled={unlocked || busy}
                  className={`group flex min-h-28 w-full items-center gap-4 rounded-lg border p-4 text-left transition duration-200 ${
                    unlocked
                      ? 'border-[var(--color-xgreen-bright)]/60 bg-[var(--color-xgreen-bright)]/10'
                      : 'border-white/10 bg-black/35 hover:-translate-y-0.5 hover:border-[var(--color-xgreen-bright)]/60 hover:bg-white/[0.04]'
                  }`}
                >
                  <div className={`relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border ${
                    unlocked
                      ? 'border-[var(--color-xgreen-bright)] bg-[var(--color-xgreen-bright)]/15'
                      : 'border-white/10 bg-white/[0.04]'
                  }`}>
                    <span className={`absolute text-2xl font-black ${
                      unlocked ? 'text-[var(--color-xgreen-bright)]' : 'text-white/30'
                    }`}>
                      {secret ? '?' : unlocked ? '★' : '◇'}
                    </span>
                    {!secret && achievement.icon_url && (
                      <img
                        src={withBasePath(achievement.icon_url)}
                        alt={`${achievement.title} achievement badge`}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.display = 'none';
                        }}
                        className="relative z-10 h-full w-full rounded-lg object-contain"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-white">
                        {secret ? 'Secret Achievement' : achievement.title}
                      </h3>
                      {unlocked && <span className="pill pill-green">Unlocked</span>}
                    </div>
                    <p className="mt-1 text-sm text-[var(--color-muted)]">
                      {secret ? 'Unlock this achievement to reveal its details.' : achievement.description}
                    </p>
                    <p className="mt-2 text-xs uppercase tracking-wider text-[var(--color-muted)]">
                      {achievement.difficulty} · {unlocked ? 'Completed' : busy ? 'Unlocking...' : 'Locked'}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-lg font-black text-[var(--color-xgreen-bright)]">
                      {achievement.gamerscore}
                    </p>
                    <p className="text-[10px] font-bold uppercase text-[var(--color-muted)]">SS</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}


