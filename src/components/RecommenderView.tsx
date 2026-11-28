import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Clock,
  Search,
} from 'lucide-react';
import {
  DemonLevel,
  GoalPacing,
  LevelProgressEntry,
  NonExtremeTier,
  RecommendedResult,
  RecommenderInput,
} from '../types';
import {
  computeRecommendations,
  GAMEMODE_TAGS,
  GAMEPLAY_TAGS,
  LENGTH_TAGS,
} from '../utils/recommender';
import { CopyIdButton } from './CopyIdButton';

interface RecommenderViewProps {
  allLevels: DemonLevel[];
  loading: boolean;
  userEntries: Record<string, LevelProgressEntry>;
  onSelectLevel: (level: DemonLevel) => void;
  onQuickTag: (level: DemonLevel, status: LevelProgressEntry['status']) => void;
  onHardestUpdate?: (name: string, attempts: number) => void;
}

const PACING_OPTIONS: Array<{ value: GoalPacing; label: string; desc: string }> = [
  { value: 'comfort', label: 'Comfort', desc: 'Slightly easier, build consistency' },
  { value: 'slight_step', label: 'Slight Step-Up', desc: 'Smooth progression' },
  { value: 'new_hardest', label: 'New Hardest', desc: 'Meaningful skill push' },
  { value: 'big_jump', label: 'Big Jump', desc: 'Ambitious rank leap' },
];

const NON_EXTREME_TIERS: Array<'None' | NonExtremeTier> = [
  'None',
  'Easy Demon',
  'Medium Demon',
  'Hard Demon',
  'Insane Demon',
];

const AVOID_CANDIDATES = ['Chokepoints', 'Unbalanced', 'Memory', '2P', 'NONG', 'Circles', 'Learny'];

export const RecommenderView: React.FC<RecommenderViewProps> = ({
  allLevels,
  loading,
  userEntries,
  onSelectLevel,
  onQuickTag,
  onHardestUpdate,
}) => {
  const [input, setInput] = useState<RecommenderInput>({
    mode: 'extreme-classic',
    hardestType: 'aredl',
    hardestLevelId: null,
    hardestNonExtremeTier: 'Insane Demon',
    hardestAttempts: 4500,
    goalPacing: 'slight_step',
    targetNonExtremeTier: 'Any',
    desiredTags: ['Wave', 'Nerve Control'],
    avoidTags: [],
    minEnjoyment: 0,
    excludeTwoPlayer: true,
    excludeLegacy: false,
  });

  const [hardestQuery, setHardestQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [results, setResults] = useState<RecommendedResult[] | null>(null);

  const extremeLevels = useMemo(
    () =>
      allLevels.filter(
        (l) => l.category === 'extreme-classic' || l.category === 'extreme-platformer'
      ),
    [allLevels]
  );

  const selectedHardestLevel = useMemo(
    () => extremeLevels.find((l) => l.id === input.hardestLevelId) ?? null,
    [extremeLevels, input.hardestLevelId]
  );

  const filteredHardestOptions = useMemo(() => {
    const q = hardestQuery.trim().toLowerCase();
    if (!q) return extremeLevels.slice(0, 25);
    return extremeLevels
      .filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          String(l.level_id).includes(q) ||
          (l.position !== null && String(l.position) === q)
      )
      .slice(0, 30);
  }, [extremeLevels, hardestQuery]);

  const toggleDesiredTag = (tag: string) => {
    setInput((prev) => ({
      ...prev,
      desiredTags: prev.desiredTags.includes(tag)
        ? prev.desiredTags.filter((t) => t !== tag)
        : [...prev.desiredTags, tag],
      avoidTags: prev.avoidTags.filter((t) => t !== tag),
    }));
  };

  const toggleAvoidTag = (tag: string) => {
    setInput((prev) => ({
      ...prev,
      avoidTags: prev.avoidTags.includes(tag)
        ? prev.avoidTags.filter((t) => t !== tag)
        : [...prev.avoidTags, tag],
      desiredTags: prev.desiredTags.filter((t) => t !== tag),
    }));
  };

  const handleFindRecommendations = (e: React.FormEvent) => {
    e.preventDefault();
    const computed = computeRecommendations(allLevels, input, userEntries);
    setResults(computed);
    if (onHardestUpdate) {
      const hName =
        input.hardestType === 'aredl' && selectedHardestLevel
          ? `${selectedHardestLevel.name} (#${selectedHardestLevel.position})`
          : input.hardestNonExtremeTier;
      onHardestUpdate(hName, input.hardestAttempts);
    }
  };

  const topOne = results && results.length > 0 ? results[0] : null;
  const runners = results && results.length > 1 ? results.slice(1) : [];

  return (
    <div className="space-y-6">
      <div className="panel-surface rounded-md p-5 sm:p-6">
        <h1 className="text-xl font-bold text-white sm:text-2xl">
          DemonListMatch Recommender
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-zinc-400 sm:text-sm">
          Input your hardest demon, attempt count, and preferred gameplay mechanics to find your next level using live AREDL v2 data and non-extreme tiers.
        </p>

        <form onSubmit={handleFindRecommendations} className="mt-5 space-y-5">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="panel-elevated rounded-md p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-200">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />
                  Current Hardest Demon
                </div>
                <div className="flex rounded border border-[#2d333e] bg-[#101216] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setInput((p) => ({ ...p, hardestType: 'aredl' }))}
                    className={`rounded px-2 py-0.5 font-medium transition ${
                      input.hardestType === 'aredl'
                        ? 'bg-rose-600 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Extreme
                  </button>
                  <button
                    type="button"
                    onClick={() => setInput((p) => ({ ...p, hardestType: 'non-extreme' }))}
                    className={`rounded px-2 py-0.5 font-medium transition ${
                      input.hardestType === 'non-extreme'
                        ? 'bg-rose-600 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Non-Extreme
                  </button>
                </div>
              </div>

              {input.hardestType === 'aredl' ? (
                <div className="relative">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
                    <input
                      type="text"
                      value={
                        selectedHardestLevel && !showDropdown
                          ? `#${selectedHardestLevel.position} — ${selectedHardestLevel.name}`
                          : hardestQuery
                      }
                      onFocus={() => {
                        setShowDropdown(true);
                        if (selectedHardestLevel) setHardestQuery('');
                      }}
                      onChange={(e) => {
                        setHardestQuery(e.target.value);
                        setShowDropdown(true);
                      }}
                      placeholder={
                        loading
                          ? 'Loading AREDL levels...'
                          : 'Search hardest (e.g. Bloodbath, Cataclysm, #500)...'
                      }
                      className="w-full rounded border border-[#2d333e] bg-[#101216] py-2 pl-8 pr-3 text-xs text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
                    />
                  </div>

                  {showDropdown && (
                    <div className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded border border-[#343b48] bg-[#16191f] p-1 shadow-xl">
                      {filteredHardestOptions.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-zinc-500">
                          No matching extreme demons found.
                        </div>
                      ) : (
                        filteredHardestOptions.map((lvl) => (
                          <button
                            key={`${lvl.category}:${lvl.id}`}
                            type="button"
                            onClick={() => {
                              setInput((p) => ({ ...p, hardestLevelId: lvl.id }));
                              setHardestQuery(lvl.name);
                              setShowDropdown(false);
                            }}
                            className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs transition hover:bg-[#252a34]"
                          >
                            <span className="font-medium text-zinc-100">
                              <span className="mr-2 font-mono text-rose-400">
                                #{lvl.position}
                              </span>
                              {lvl.name}
                            </span>
                            <span className="text-[11px] text-zinc-500">
                              {lvl.category === 'extreme-platformer' ? 'Plat' : 'Classic'}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {NON_EXTREME_TIERS.map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() =>
                        setInput((p) => ({ ...p, hardestNonExtremeTier: tier }))
                      }
                      className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
                        input.hardestNonExtremeTier === tier
                          ? 'border-rose-500 bg-rose-600/20 text-white'
                          : 'border-[#2d333e] bg-[#101216] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label className="text-zinc-300">Attempts taken to beat</label>
                  <span className="font-mono font-semibold text-rose-400">
                    {input.hardestAttempts.toLocaleString()}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={500000}
                    value={input.hardestAttempts}
                    onChange={(e) =>
                      setInput((p) => ({
                        ...p,
                        hardestAttempts: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="w-24 rounded border border-[#2d333e] bg-[#101216] px-2.5 py-1 font-mono text-xs text-white focus:border-rose-500 focus:outline-none"
                  />
                  {[1000, 3000, 7500, 15000, 30000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setInput((p) => ({ ...p, hardestAttempts: preset }))}
                      className={`rounded border px-2 py-1 font-mono text-[11px] transition ${
                        input.hardestAttempts === preset
                          ? 'border-rose-500/70 bg-rose-600/20 text-rose-200'
                          : 'border-[#2d333e] bg-[#101216] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {preset.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="panel-elevated rounded-md p-4">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-200">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-500" />
                Target Category &amp; Pacing
              </div>

              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {[
                  { id: 'extreme-classic', label: 'Extreme' },
                  { id: 'extreme-platformer', label: 'Platformer' },
                  { id: 'non-extreme', label: 'Easy–Insane' },
                  { id: 'any', label: 'All' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setInput((p) => ({
                        ...p,
                        mode: m.id as RecommenderInput['mode'],
                      }))
                    }
                    className={`rounded border px-2.5 py-1.5 text-xs font-medium transition ${
                      input.mode === m.id
                        ? 'border-rose-500 bg-rose-600/20 text-white'
                        : 'border-[#2d333e] bg-[#101216] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {input.mode === 'non-extreme' && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {(['Any', 'Easy Demon', 'Medium Demon', 'Hard Demon', 'Insane Demon'] as const).map(
                    (tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() =>
                          setInput((p) => ({ ...p, targetNonExtremeTier: tier }))
                        }
                        className={`rounded border px-2 py-0.5 text-[11px] font-medium transition ${
                          input.targetNonExtremeTier === tier
                            ? 'border-blue-500 bg-blue-600/20 text-white'
                            : 'border-[#2d333e] bg-[#101216] text-zinc-400 hover:text-white'
                        }`}
                      >
                        {tier}
                      </button>
                    )
                  )}
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2">
                {PACING_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setInput((p) => ({ ...p, goalPacing: opt.value }))}
                    className={`rounded border p-2 text-left transition ${
                      input.goalPacing === opt.value
                        ? 'border-blue-500 bg-blue-600/15 text-white'
                        : 'border-[#2d333e] bg-[#101216] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[11px] text-zinc-500">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="panel-elevated rounded-md p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-200">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />
              Gameplay &amp; Mechanic Filters
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <div className="mb-1.5 text-xs text-zinc-400">Gamemodes &amp; Duals</div>
                <div className="flex flex-wrap gap-1.5">
                  {GAMEMODE_TAGS.map((tag) => {
                    const active = input.desiredTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleDesiredTag(tag)}
                        className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? 'border-rose-500 bg-rose-600/20 text-rose-100'
                            : 'border-[#2d333e] bg-[#101216] text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs text-zinc-400">
                  Traits (Nerve Control, High CPS, Flow, Timings...)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {GAMEPLAY_TAGS.map((tag) => {
                    const active = input.desiredTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleDesiredTag(tag)}
                        className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? 'border-blue-500 bg-blue-600/20 text-blue-100'
                            : 'border-[#2d333e] bg-[#101216] text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 text-xs text-zinc-400">Length</div>
                <div className="flex flex-wrap gap-1.5">
                  {LENGTH_TAGS.map((tag) => {
                    const active = input.desiredTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleDesiredTag(tag)}
                        className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? 'border-rose-500 bg-rose-600/20 text-white'
                            : 'border-[#2d333e] bg-[#101216] text-zinc-400 hover:text-white'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs text-zinc-400">Avoid Tags</div>
                <div className="flex flex-wrap gap-1.5">
                  {AVOID_CANDIDATES.map((tag) => {
                    const active = input.avoidTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleAvoidTag(tag)}
                        className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? 'border-red-500 bg-red-950/60 text-red-200'
                            : 'border-[#2d333e] bg-[#101216] text-zinc-400 hover:text-white'
                        }`}
                      >
                        {active ? `Exclude: ${tag}` : tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#262b34] pt-3">
              <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-300">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={input.excludeTwoPlayer}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, excludeTwoPlayer: e.target.checked }))
                    }
                    className="rounded accent-rose-500"
                  />
                  Exclude 2-Player levels
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={input.excludeLegacy}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, excludeLegacy: e.target.checked }))
                    }
                    className="rounded accent-rose-500"
                  />
                  Main List only
                </label>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="text-zinc-400">
                  Min EDEL Enjoyment:{' '}
                  <strong className="font-mono text-zinc-200">
                    {input.minEnjoyment}%
                  </strong>
                </span>
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={input.minEnjoyment}
                  onChange={(e) =>
                    setInput((p) => ({ ...p, minEnjoyment: Number(e.target.value) }))
                  }
                  className="w-28 accent-rose-500"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50 sm:w-auto"
          >
            {loading ? 'Loading AREDL Database...' : 'Find Recommended Demons'}
          </button>
        </form>
      </div>

      {results && (
        <div className="space-y-5">
          {topOne ? (
            <>
              <div>
                <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-200">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />
                  TOP 1 Recommended For You
                </div>

                <div
                  onClick={() => onSelectLevel(topOne.level)}
                  className="panel-surface group cursor-pointer rounded-md p-5 transition hover:border-zinc-500"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-rose-600 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                          {topOne.score}% Match
                        </span>
                        <span className="rounded bg-[#232832] px-2 py-0.5 font-mono text-xs text-zinc-200">
                          {topOne.level.position !== null
                            ? `#${topOne.level.position} AREDL`
                            : topOne.level.difficultyLabel}
                        </span>
                        {topOne.level.edel_enjoyment !== null && (
                          <span className="rounded bg-[#232832] px-2 py-0.5 font-mono text-xs text-zinc-300">
                            EDEL {topOne.level.edel_enjoyment}/100
                          </span>
                        )}
                      </div>

                      <h2 className="text-2xl font-bold text-white group-hover:text-rose-400">
                        {topOne.level.name}
                      </h2>

                      <p className="max-w-2xl text-xs leading-relaxed text-zinc-400 sm:text-sm">
                        {topOne.level.description ||
                          'Click to inspect full level details, creator credits, and verification video.'}
                      </p>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {topOne.matchReasons.map((reason, idx) => (
                          <span
                            key={idx}
                            className="rounded border border-[#2d333e] bg-[#101216] px-2 py-0.5 text-[11px] text-zinc-300"
                          >
                            {reason}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {topOne.level.tags.slice(0, 8).map((tag) => (
                          <span
                            key={tag}
                            className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                              topOne.matchedTags.includes(tag)
                                ? 'bg-rose-600/20 text-rose-200'
                                : 'bg-[#22262f] text-zinc-400'
                            }`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
                      <CopyIdButton levelId={topOne.level.level_id} />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickTag(topOne.level, 'in_progress');
                          }}
                          className="inline-flex items-center gap-1 rounded border border-[#2d333e] bg-[#1c2028] px-2.5 py-1 text-xs text-amber-200 hover:border-amber-500/50"
                        >
                          <Clock className="h-3 w-3" />
                          In Progress
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickTag(topOne.level, 'beaten');
                          }}
                          className="inline-flex items-center gap-1 rounded border border-[#2d333e] bg-[#1c2028] px-2.5 py-1 text-xs text-emerald-300 hover:border-emerald-500/50"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Beaten
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickTag(topOne.level, 'wishlist');
                          }}
                          className="inline-flex items-center gap-1 rounded border border-[#2d333e] bg-[#1c2028] px-2.5 py-1 text-xs text-zinc-200 hover:border-zinc-500"
                        >
                          <Bookmark className="h-3 w-3" />
                          Wishlist
                        </button>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs text-zinc-400 group-hover:text-rose-400">
                        View Level Details
                        <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {runners.length > 0 && (
                <div>
                  <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-200">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-500" />
                    Other Recommended Levels
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {runners.map((res, idx) => (
                      <div
                        key={`${res.level.category}:${res.level.id}`}
                        onClick={() => onSelectLevel(res.level)}
                        className="panel-surface group flex cursor-pointer flex-col justify-between rounded-md p-4 transition hover:border-zinc-500"
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono font-semibold text-zinc-300">
                              #{idx + 2} • {res.score}% Match
                            </span>
                            <span className="font-mono text-rose-400">
                              {res.level.position !== null
                                ? `#${res.level.position}`
                                : res.level.difficultyLabel}
                            </span>
                          </div>
                          <h4 className="mt-1.5 text-base font-bold text-white group-hover:text-rose-400">
                            {res.level.name}
                          </h4>
                          <p className="mt-1 text-xs text-zinc-400">
                            {res.pacingNote}
                            {res.level.edel_enjoyment !== null
                              ? ` • EDEL ${res.level.edel_enjoyment}/100`
                              : ''}
                          </p>
                          <div className="mt-2.5 flex flex-wrap gap-1">
                            {res.level.tags.slice(0, 5).map((tag) => (
                              <span
                                key={tag}
                                className={`rounded px-1.5 py-0.5 text-[11px] ${
                                  res.matchedTags.includes(tag)
                                    ? 'bg-rose-600/20 text-rose-200'
                                    : 'bg-[#22262f] text-zinc-400'
                                }`}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-[#262b34] pt-2.5">
                          <CopyIdButton levelId={res.level.level_id} compact />
                          <span className="inline-flex items-center gap-0.5 text-xs text-zinc-400 group-hover:text-white">
                            Details
                            <ChevronRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="panel-surface rounded-md p-6 text-center text-xs text-zinc-400">
              No levels matched your exact filters. Try relaxing your Avoid Tags or minimum enjoyment.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
