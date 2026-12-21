'use client';

import Link from 'next/link';
import { useRef } from 'react';
import type { PointerEvent } from 'react';
import type { Game } from '@/lib/types';
import { GameCover } from '@/components/GameCover';

export function GameTiltCard({ game }: { game: Game }) {
  const cardRef = useRef<HTMLAnchorElement>(null);

  function handlePointerMove(event: PointerEvent<HTMLAnchorElement>) {
    if (event.pointerType !== 'mouse') return;

    const card = cardRef.current;
    if (!card) return;

    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    card.style.setProperty('--rotate-x', `${(0.5 - y) * 16}deg`);
    card.style.setProperty('--rotate-y', `${(x - 0.5) * 16}deg`);
    card.style.setProperty('--shine-x', `${x * 100}%`);
    card.style.setProperty('--shine-y', `${y * 100}%`);
    card.style.setProperty('--shine-opacity', '1');
  }

  function resetCard() {
    const card = cardRef.current;
    if (!card) return;

    card.style.setProperty('--rotate-x', '0deg');
    card.style.setProperty('--rotate-y', '0deg');
    card.style.setProperty('--shine-x', '50%');
    card.style.setProperty('--shine-y', '50%');
    card.style.setProperty('--shine-opacity', '0');
  }

  return (
    <Link
      ref={cardRef}
      href={`/games/${encodeURIComponent(game.slug)}`}
      className="game-tilt-card"
      onPointerMove={handlePointerMove}
      onPointerLeave={resetCard}
      onBlur={resetCard}
    >
      <div className="game-tilt-cover">
        <GameCover game={game} className="aspect-[2/3] w-full" />

        <div className="game-tilt-shine" aria-hidden="true" />

        <div className="game-tilt-score">
          {game.max_gamerscore}SS
        </div>
      </div>

      <div className="game-tilt-details">
        <h2>{game.title}</h2>
        <p>{game.description || 'Steam360 achievement integration'}</p>
        <span>View achievements →</span>
      </div>
    </Link>
  );
}
