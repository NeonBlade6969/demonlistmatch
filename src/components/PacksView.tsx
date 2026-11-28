import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight } from 'lucide-react';
import { DemonLevel, LevelProgressEntry, UserProfile } from '../types';
import { CopyIdButton } from './CopyIdButton';

interface PacksViewProps {
  allLevels: DemonLevel[];
  loading: boolean;
  profile: UserProfile;
  onSelectLevel: (level: DemonLevel) => void;
}

interface DemonPack {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  levels: DemonLevel[];
}

function pickTopByEnjoyment(levels: DemonLevel[], count = 6): DemonLevel[] {
  return [...levels]
    .sort((a, b) => (b.edel_enjoyment ?? 50) - (a.edel_enjoyment ?? 50))
    .slice(0, count);
}

export const PacksView: React.FC<PacksViewProps> = ({
  allLevels,
  loading,
  profile,
  onSelectLevel,
}) => {
  const [selectedPackId, setSelectedPackId] = useState<string>('for-you');

  const packs = useMemo<DemonPack[]>(() => {
    const classic = allLevels.filter((l) => l.category === 'extreme-classic');
    const nonExtreme = allLevels.filter((l) => l.category === 'non-extreme');

    const tagCounts: Record<string, number> = {};
    Object.values(profile.entries).forEach((e: LevelProgressEntry) => {
      if (e.status === 'beaten' || e.status === 'in_progress') {
        (e.tags || []).forEach((t) => {
          tagCounts[t] = (tagCounts[t] || 0) + 1;
        });
      }
    });
    const topUserTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([t]) => t);

    const personalPool =
      topUserTags.length > 0
        ? classic.filter((l) => topUserTags.some((t) => l.tags.includes(t)))
        : classic.filter((l) => (l.position ?? 0) >= Math.max(1, classic.length - 350));

    const forYouLevels = pickTopByEnjoyment(personalPool, 6);

    const nerveLevels = pickTopByEnjoyment(
      classic.filter(
        (l) =>
          l.tags.includes('Nerve Control') &&
          (l.tags.includes('XL') || l.tags.includes('XXL') || l.tags.includes('Long'))
      ),
      6
    );

    const waveCpsLevels = pickTopByEnjoyment(
      classic.filter((l) => l.tags.includes('Wave') && l.tags.includes('High CPS')),
      6
    );

    const flowLevels = pickTopByEnjoyment(
      classic.filter((l) => l.tags.includes('Flow') && l.tags.includes('Clicksync')),
      6
    );

    const entryExtremes = pickTopByEnjoyment(
      classic.filter((l) => (l.position ?? 0) >= Math.max(1, classic.length - 280)),
      6
    );

    const timingsLevels = pickTopByEnjoyment(
      classic.filter((l) => l.tags.includes('Timings') && !l.tags.includes('Fast-Paced')),
      6
    );

    const ladderLevels = [
      ...nonExtreme.filter((l) => l.difficultyLabel === 'Easy Demon').slice(0, 2),
      ...nonExtreme.filter((l) => l.difficultyLabel === 'Medium Demon').slice(0, 2),
      ...nonExtreme.filter((l) => l.difficultyLabel === 'Hard Demon').slice(0, 1),
      ...nonExtreme.filter((l) => l.difficultyLabel === 'Insane Demon').slice(0, 1),
    ];

    return [
      {
        id: 'for-you',
        title: topUserTags.length > 0 ? 'Tailored For Your Profile' : 'Starter Extreme Picks',
        subtitle:
          topUserTags.length > 0
            ? `Built from your most-played tags: ${topUserTags.join(', ')}`
            : 'High-enjoyment entry extremes from the AREDL list',
        badge: 'Personalized',
        levels: forYouLevels,
      },
      {
        id: 'nerve',
        title: 'Nerve Control & Endurance',
        subtitle: 'Long, XL, and XXL extremes built to train late-level consistency',
        badge: 'Endurance',
        levels: nerveLevels,
      },
      {
        id: 'wave-cps',
        title: 'Wave & High CPS',
        subtitle: 'Fast wave corridors and high click-per-second extremes',
        badge: 'Skill',
        levels: waveCpsLevels,
      },
      {
        id: 'flow',
        title: 'Flow & Clicksync',
        subtitle: 'Music-synced, learny flow gameplay with high EDEL ratings',
        badge: 'Flow',
        levels: flowLevels,
      },
      {
        id: 'entry-extremes',
        title: 'Entry Extreme Pack',
        subtitle: 'Top-rated beginner-friendly extremes near the bottom of AREDL',
        badge: 'Entry',
        levels: entryExtremes,
      },
      {
        id: 'timings',
        title: 'Timings & Precision',
        subtitle: 'Controlled-pace timing levels without chaotic speed bursts',
        badge: 'Precision',
        levels: timingsLevels,
      },
      {
        id: 'non-extreme-ladder',
        title: 'Easy to Insane Ladder',
        subtitle: 'Step-by-step progression from Easy Demon up to Insane Demon',
        badge: 'Non-Extreme',
        levels: ladderLevels,
      },
    ];
  }, [allLevels, profile.entries]);

  const activePack = packs.find((p) => p.id === selectedPackId) ?? packs[0];

  const getPackProgress = (pack: DemonPack) => {
    const total = pack.levels.length;
    if (total === 0) return { beaten: 0, total: 0, pct: 0 };
    const beaten = pack.levels.filter(
      (l) => profile.entries[`${l.category}:${l.id}`]?.status === 'beaten'
    ).length;
    return { beaten, total, pct: Math.round((beaten / total) * 100) };
  };

  return (
    <div className="space-y-5">
      <div className="panel-surface rounded-md p-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-200">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />
          Recommendation Packs
        </div>
        <p className="mt-1 text-xs text-zinc-400">
          Curated 6-level packs generated dynamically from live AREDL v2 tags, EDEL enjoyment scores, and your tagged profile progress.
        </p>

        {loading ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-md bg-[#1d2129]" />
            ))}
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {packs.map((pack) => {
              const prog = getPackProgress(pack);
              const isSelected = activePack?.id === pack.id;
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => setSelectedPackId(pack.id)}
                  className={`rounded-md border p-3.5 text-left transition ${
                    isSelected
                      ? 'border-rose-500/70 bg-[#21252e]'
                      : 'border-[#272c35] bg-[#13161b] hover:border-[#373e4a] hover:bg-[#191d24]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">{pack.title}</span>
                    <span className="rounded bg-[#262b34] px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                      {pack.badge}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-zinc-400">{pack.subtitle}</p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-400">
                    <span>
                      {prog.beaten}/{prog.total} beaten
                    </span>
                    <span className="font-mono text-zinc-300">{prog.pct}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#0f1115]">
                    <div
                      className="h-full bg-rose-500 transition-all"
                      style={{ width: `${prog.pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {!loading && activePack && (
        <div className="panel-surface overflow-hidden rounded-md">
          <div className="border-b border-[#262b34] bg-[#1a1d24] px-4 py-3">
            <h2 className="text-sm font-semibold text-white">{activePack.title}</h2>
            <p className="text-xs text-zinc-400">{activePack.subtitle}</p>
          </div>

          <div className="divide-y divide-[#232730]">
            {activePack.levels.map((lvl) => {
              const entry = profile.entries[`${lvl.category}:${lvl.id}`];
              const isBeaten = entry?.status === 'beaten';
              return (
                <div
                  key={`${lvl.category}:${lvl.id}`}
                  onClick={() => onSelectLevel(lvl)}
                  className="group flex cursor-pointer flex-col gap-2 px-4 py-3 transition hover:bg-[#1e222b] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded border border-[#2d333e] bg-[#111318] py-1 font-mono">
                      {lvl.position !== null ? (
                        <span className="text-xs font-semibold text-rose-400">
                          #{lvl.position}
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-zinc-300">
                          {lvl.difficultyLabel.split(' ')[0]}
                        </span>
                      )}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-white group-hover:text-rose-400">
                          {lvl.name}
                        </span>
                        {isBeaten && (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-950/70 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            Beaten
                          </span>
                        )}
                        {entry && entry.status === 'in_progress' && (
                          <span className="rounded bg-amber-950/70 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                            {entry.percent}%
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {lvl.tags.slice(0, 5).map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-[#22262f] px-1.5 py-0.5 text-[11px] text-zinc-400"
                          >
                            {tag}
                          </span>
                        ))}
                        {lvl.edel_enjoyment !== null && (
                          <span className="rounded bg-[#22262f] px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">
                            EDEL {lvl.edel_enjoyment}%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5 self-end sm:self-center">
                    <CopyIdButton levelId={lvl.level_id} compact />
                    <ChevronRight className="h-4 w-4 text-zinc-500 group-hover:text-zinc-200" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
