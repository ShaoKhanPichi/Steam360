"use client";

import React from "react";

type GameDetailProps = {
  slug?: string;
  title?: string;
  game?: {
    slug?: string;
    title?: string;
    name?: string;
    description?: string;
  };
};

const PATCH_ZIPS: Record<string, { label: string; url: string; note: string }> = {
  undertale: {
    label: "Download ShaoScore-Release.zip (v1.0.0)",
    url: "https://github.com/ShaoKhanPichi/Steam360/releases/latest/download/ShaoScore-Release.zip",
    note: "Extract next to UNDERTALE.exe and launch via Play_ShaoScore.bat. Normal saves stay intact.",
  },
};

export default function GameDetailClient(props: GameDetailProps) {
  const slug = (props.slug ?? props.game?.slug ?? "undertale").toLowerCase();
  const title = props.title ?? props.game?.title ?? props.game?.name ?? "Undertale";
  const description = props.game?.description ?? "";
  const patch = PATCH_ZIPS[slug];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 text-white">
      <h1 className="text-3xl font-bold tracking-wide">{title}</h1>
      {description ? <p className="mt-3 text-zinc-300">{description}</p> : null}

      {patch ? (
        <section className="mt-6 rounded border border-emerald-400/60 bg-black/75 p-5">
          <div className="text-sm font-semibold uppercase tracking-wider text-emerald-300">
            Patch Zip Download
          </div>
          <p className="mt-1 text-sm text-zinc-300">{patch.note}</p>
          <a
            href={patch.url}
            download
            className="mt-4 inline-block rounded bg-emerald-500 px-5 py-2.5 text-sm font-bold text-black hover:bg-emerald-400"
          >
            {patch.label}
          </a>
        </section>
      ) : (
        <section className="mt-6 rounded border border-zinc-700 bg-black/60 p-5 text-sm text-zinc-400">
          No patch zip published for this game yet.
        </section>
      )}
    </div>
  );
}

