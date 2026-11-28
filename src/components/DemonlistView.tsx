import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Filter, Search } from 'lucide-react';
import { DemonCategory, DemonLevel, LevelProgressEntry } from '../types';
import { CopyIdButton } from './CopyIdButton';

interface DemonlistViewProps {
  classicLevels: DemonLevel[];
  platformerLevels: DemonLevel[];
  nonExtremeLevels: DemonLevel[];
  activeCategory: DemonCategory;
  onCategoryChange: (cat: DemonCategory) => void;
  loading: boolean;
  userEntries: Record<string, LevelProgressEntry>;
  onSelectLevel: (level: DemonLevel) => void;
}

const PAGE_SIZE = 50;

export const DemonlistView: React.FC<DemonlistViewProps> = ({
  classicLevels,
  platformerLevels,
  nonExtremeLevels,
  activeCategory,
  onCategoryChange,
  loading,
  userEntries,
  onSelectLevel,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'MainList' | 'Legacy'>('All');
  const [tagFilter, setTagFilter] = useState<string>('All');
  const [page, setPage] = useState(1);

  const activeSource = useMemo(() => {
    if (activeCategory === 'extreme-classic') return classicLevels;
    if (activeCategory === 'extreme-platformer') return platformerLevels;
    return nonExtremeLevels;
  }, [activeCategory, classicLevels, platformerLevels, nonExtremeLevels]);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    activeSource.forEach((l) => l.tags.forEach((t) => set.add(t)));
    return ['All', ...Array.from(set).sort()];
  }, [activeSource]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeSource.filter((lvl) => {
      if (
        activeCategory !== 'non-extreme' &&
        statusFilter !== 'All' &&
        lvl.status !== statusFilter
      ) {
        return false;
      }
      if (tagFilter !== 'All' && !lvl.tags.includes(tagFilter)) {
        return false;
      }
      if (q) {
        const matchName = lvl.name.toLowerCase().includes(q);
        const matchId = String(lvl.level_id).includes(q);
        const matchPos = lvl.position !== null && String(lvl.position) === q;
        const matchDesc = (lvl.description || '').toLowerCase().includes(q);
        if (!matchName && !matchId && !matchPos && !matchDesc) return false;
      }
      return true;
    });
  }, [activeSource, activeCategory, statusFilter, tagFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleTabChange = (tab: DemonCategory) => {
    onCategoryChange(tab);
    setPage(1);
    setTagFilter('All');
    setStatusFilter('All');
  };

  return (
    <div className="space-y-5">
      <div className="panel-surface rounded-md p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-200">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />
              Integrated Demonlist
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Live rankings from api.aredl.net/v2 plus Easy–Insane Demon catalog. Click any row to inspect or tag progress.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'extreme-classic', label: `Classic (${classicLevels.length})` },
              { id: 'extreme-platformer', label: `Platformer (${platformerLevels.length})` },
              { id: 'non-extreme', label: `Easy–Insane (${nonExtremeLevels.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id as DemonCategory)}
                className={`rounded border px-3 py-1.5 text-xs font-medium transition ${
                  activeCategory === tab.id
                    ? 'border-rose-500 bg-rose-600/20 text-white'
                    : 'border-[#2d333e] bg-[#101216] text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, #rank, or GD Level ID..."
              className="w-full rounded border border-[#2d333e] bg-[#101216] py-2 pl-8 pr-3 text-xs text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
            />
          </div>

          {activeCategory !== 'non-extreme' && (
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'All' | 'MainList' | 'Legacy');
                setPage(1);
              }}
              className="rounded border border-[#2d333e] bg-[#101216] px-3 py-2 text-xs text-zinc-200 focus:border-rose-500 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="MainList">Main List Only</option>
              <option value="Legacy">Legacy Only</option>
            </select>
          )}

          <div className="relative flex items-center">
            <Filter className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-zinc-500" />
            <select
              value={tagFilter}
              onChange={(e) => {
                setTagFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded border border-[#2d333e] bg-[#101216] py-2 pl-8 pr-3 text-xs text-zinc-200 focus:border-rose-500 focus:outline-none"
            >
              {availableTags.map((t) => (
                <option key={t} value={t}>
                  {t === 'All' ? 'All Tags' : t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading && activeCategory !== 'non-extreme' ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded bg-[#181b22]" />
          ))}
        </div>
      ) : (
        <div className="panel-surface overflow-hidden rounded-md divide-y divide-[#232730]">
          {pageItems.map((lvl) => {
            const entry = userEntries[`${lvl.category}:${lvl.id}`];
            return (
              <div
                key={`${lvl.category}:${lvl.id}`}
                onClick={() => onSelectLevel(lvl)}
                className="group flex cursor-pointer flex-col gap-2.5 px-4 py-3 transition hover:bg-[#1d212a] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded border border-[#2d333e] bg-[#101216] py-1.5 font-mono">
                    {lvl.position !== null ? (
                      <span className="text-xs font-bold text-rose-400">
                        #{lvl.position}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-zinc-300">
                        {lvl.difficultyLabel.split(' ')[0]}
                      </span>
                    )}
                    {lvl.points > 0 && (
                      <span className="text-[10px] text-zinc-500">{lvl.points}pt</span>
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-white group-hover:text-rose-400">
                        {lvl.name}
                      </span>
                      {lvl.status === 'Legacy' && (
                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
                          Legacy
                        </span>
                      )}
                      {entry && entry.status !== 'not_started' && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                            entry.status === 'beaten'
                              ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-700/40'
                              : entry.status === 'in_progress'
                              ? 'bg-amber-950/70 text-amber-300 border border-amber-700/40'
                              : entry.status === 'wishlist'
                              ? 'bg-blue-950/70 text-blue-300 border border-blue-700/40'
                              : 'bg-rose-950/70 text-rose-300 border border-rose-700/40'
                          }`}
                        >
                          {entry.status === 'in_progress'
                            ? `${entry.percent}%`
                            : entry.status.replace('_', ' ')}
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap gap-1">
                      {lvl.tags.slice(0, 6).map((tag) => (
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

          {pageItems.length === 0 && (
            <div className="p-8 text-center text-xs text-zinc-400">
              No demons matched your search or filter criteria.
            </div>
          )}
        </div>
      )}

      {totalPages > 1 && (
        <div className="panel-surface flex items-center justify-between rounded-md px-4 py-2.5 text-xs text-zinc-400">
          <span>
            {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of{' '}
            {filtered.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded border border-[#2d333e] bg-[#101216] px-2.5 py-1 text-zinc-200 disabled:opacity-40 hover:border-zinc-500"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="font-mono text-zinc-200">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded border border-[#2d333e] bg-[#101216] px-2.5 py-1 text-zinc-200 disabled:opacity-40 hover:border-zinc-500"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
