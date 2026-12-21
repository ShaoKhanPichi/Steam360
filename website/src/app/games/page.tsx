'use client';

import { useEffect, useState } from 'react';
import { GameTiltCard } from '@/components/GameTiltCard';
import { createClient } from '@/lib/supabase/client';
import type { Game } from '@/lib/types';

export default function GamesPage() {
  const [games, setGames] = useState<Game[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadGames() {
      const { data, error } = await createClient()
        .from('games')
        .select('*')
        .order('title');

      if (!mounted) return;

      if (error) {
        console.error('Steam360 games loading error:', error.message);
      }

      setGames((data as Game[] | null) ?? []);
      setLoading(false);
    }

    void loadGames();

    return () => {
      mounted = false;
    };
  }, []);

  const filtered = games.filter((game) =>
    game.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex-1">
          <h1 className="blade-title">Games Catalog</h1>
          <p className="mt-2 text-sm text-[var(--color-muted)]">
            Explore supported games and Steam360 achievement integrations.
          </p>
        </div>

        <input
          type="text"
          placeholder="Search games..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="field w-full text-sm sm:w-64"
          aria-label="Search games"
        />
      </div>

      {loading ? (
        <p className="text-sm text-[var(--color-muted)]">
          Loading games...
        </p>
      ) : filtered.length === 0 ? (
        <div className="panel p-6 text-sm text-[var(--color-muted)]">
          {games.length === 0
            ? 'No games are currently available.'
            : `No games match "${search}".`}
        </div>
      ) : (
        <div className="game-tilt-grid">
          {filtered.map((game) => (
            <GameTiltCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  );
}
