import React, { useMemo, useState } from 'react';
import { Cookie, Download, Trash2, User } from 'lucide-react';
import { DemonLevel, LevelProgressEntry, UserProfile } from '../types';
import { CookieConsentState } from '../utils/cookies';
import { CopyIdButton } from './CopyIdButton';

interface ProfileViewProps {
  profile: UserProfile;
  allLevels: DemonLevel[];
  consent: CookieConsentState;
  onAcceptCookies: () => void;
  onUpdateUsername: (name: string) => void;
  onClearProfile: () => void;
  onSelectLevel: (level: DemonLevel) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  allLevels,
  consent,
  onAcceptCookies,
  onUpdateUsername,
  onClearProfile,
  onSelectLevel,
}) => {
  const [filterTab, setFilterTab] = useState<'beaten' | 'in_progress' | 'wishlist' | 'all'>(
    'beaten'
  );
  const [editingName, setEditingName] = useState(profile.username);

  const entriesList = useMemo(
    () =>
      Object.values(profile.entries)
        .filter((e) => e.status !== 'not_started')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [profile.entries]
  );

  const beaten = useMemo(
    () => entriesList.filter((e) => e.status === 'beaten'),
    [entriesList]
  );
  const inProgress = useMemo(
    () => entriesList.filter((e) => e.status === 'in_progress'),
    [entriesList]
  );
  const wishlist = useMemo(
    () => entriesList.filter((e) => e.status === 'wishlist'),
    [entriesList]
  );

  const totalPoints = useMemo(
    () => beaten.reduce((sum, e) => sum + (e.points || 0), 0),
    [beaten]
  );

  const totalAttempts = useMemo(
    () => entriesList.reduce((sum, e) => sum + (e.attempts || 0), 0),
    [entriesList]
  );

  const avgEnjoyment = useMemo(() => {
    const rated = entriesList.filter((e) => typeof e.personalEnjoyment === 'number');
    if (rated.length === 0) return null;
    const sum = rated.reduce((s, e) => s + (e.personalEnjoyment || 0), 0);
    return (sum / rated.length).toFixed(1);
  }, [entriesList]);

  const hardestBeaten = useMemo(() => {
    const ranked = beaten
      .filter((e) => e.position !== null)
      .sort((a, b) => (a.position ?? 99999) - (b.position ?? 99999));
    if (ranked.length > 0) return `#${ranked[0].position} ${ranked[0].name}`;
    if (profile.hardestName) return profile.hardestName;
    if (beaten.length > 0) return beaten[0].name;
    return 'Not set yet';
  }, [beaten, profile.hardestName]);

  const topTags = useMemo(() => {
    const counts: Record<string, number> = {};
    [...beaten, ...inProgress].forEach((e) => {
      (e.tags || []).forEach((t) => {
        counts[t] = (counts[t] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [beaten, inProgress]);

  const displayedEntries = useMemo(() => {
    if (filterTab === 'beaten') return beaten;
    if (filterTab === 'in_progress') return inProgress;
    if (filterTab === 'wishlist') return wishlist;
    return entriesList;
  }, [filterTab, beaten, inProgress, wishlist, entriesList]);

  const handleOpenEntry = (entry: LevelProgressEntry) => {
    const found = allLevels.find(
      (l) => l.id === entry.id && l.category === entry.category
    );
    if (found) {
      onSelectLevel(found);
      return;
    }
    onSelectLevel({
      id: entry.id,
      name: entry.name,
      position: entry.position,
      points: entry.points,
      status: entry.category === 'non-extreme' ? 'NonExtreme' : 'MainList',
      level_id: entry.level_id,
      two_player: false,
      tags: entry.tags,
      description: null,
      song: null,
      edel_enjoyment: null,
      gddl_tier: null,
      nlw_tier: null,
      category: entry.category,
      difficultyLabel: entry.difficultyLabel,
    });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `demonlistmatch-${profile.username}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {consent !== 'accepted' && (
        <div className="flex flex-col gap-3 rounded-md border border-amber-500/30 bg-amber-950/20 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 text-xs text-amber-200">
            <Cookie className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Cookies are disabled. Your stats are stored for this session only and will reset on refresh.
            </span>
          </div>
          <button
            type="button"
            onClick={onAcceptCookies}
            className="shrink-0 rounded bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
          >
            Enable Cookie Storage
          </button>
        </div>
      )}

      <div className="panel-surface rounded-md p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded border border-[#2d333e] bg-[#101216] text-zinc-300">
              <User className="h-6 w-6" />
            </div>
            <div>
              <input
                type="text"
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onBlur={() => onUpdateUsername(editingName.trim() || 'User')}
                className="border-b border-transparent bg-transparent text-xl font-bold text-white focus:border-rose-500 focus:outline-none"
              />
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span>
                  Hardest: <strong className="text-rose-400">{hardestBeaten}</strong>
                </span>
                {consent === 'accepted' && (
                  <span className="rounded bg-emerald-950/60 px-1.5 py-0.5 text-[10px] text-emerald-300">
                    Saved in Cookies
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded border border-[#2d333e] bg-[#1c2028] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={onClearProfile}
              className="inline-flex items-center gap-1.5 rounded border border-[#2d333e] bg-[#1c2028] px-3 py-1.5 text-xs font-medium text-rose-300 hover:border-rose-500/50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Data
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded border border-[#262b34] bg-[#101216] p-3">
            <div className="text-[11px] text-zinc-500">Beaten</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-emerald-400">
              {beaten.length}
            </div>
          </div>
          <div className="rounded border border-[#262b34] bg-[#101216] p-3">
            <div className="text-[11px] text-zinc-500">In Progress</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-amber-300">
              {inProgress.length}
            </div>
          </div>
          <div className="rounded border border-[#262b34] bg-[#101216] p-3">
            <div className="text-[11px] text-zinc-500">Wishlist</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-blue-300">
              {wishlist.length}
            </div>
          </div>
          <div className="rounded border border-[#262b34] bg-[#101216] p-3">
            <div className="text-[11px] text-zinc-500">AREDL Points</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-rose-400">
              {totalPoints.toLocaleString()}
            </div>
          </div>
          <div className="rounded border border-[#262b34] bg-[#101216] p-3">
            <div className="text-[11px] text-zinc-500">Logged Atts</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-white">
              {totalAttempts.toLocaleString()}
            </div>
          </div>
          <div className="rounded border border-[#262b34] bg-[#101216] p-3">
            <div className="text-[11px] text-zinc-500">Avg Enjoyment</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-zinc-200">
              {avgEnjoyment ? `${avgEnjoyment}/10` : '—'}
            </div>
          </div>
        </div>

        {topTags.length > 0 && (
          <div className="mt-4 border-t border-[#262b34] pt-3.5">
            <div className="mb-2 text-[11px] font-medium text-zinc-400">
              Top Gameplay Tags
            </div>
            <div className="flex flex-wrap gap-1.5">
              {topTags.map(([tag, count]) => (
                <span
                  key={tag}
                  className="rounded border border-[#2d333e] bg-[#1c2028] px-2.5 py-0.5 text-xs text-zinc-200"
                >
                  {tag} <span className="ml-1 font-mono text-rose-400">×{count}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'beaten', label: `Beaten (${beaten.length})` },
            { id: 'in_progress', label: `In Progress (${inProgress.length})` },
            { id: 'wishlist', label: `Wishlist (${wishlist.length})` },
            { id: 'all', label: `All Tagged (${entriesList.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterTab(t.id as typeof filterTab)}
              className={`rounded border px-3 py-1.5 text-xs font-medium transition ${
                filterTab === t.id
                  ? 'border-rose-500 bg-rose-600/20 text-white'
                  : 'border-[#2d333e] bg-[#16191f] text-zinc-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {displayedEntries.length === 0 ? (
          <div className="panel-surface rounded-md p-8 text-center text-xs text-zinc-400">
            No levels tagged in this category yet. Click any demon from the Recommender, Packs, or Demonlist to tag your progress.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {displayedEntries.map((entry) => (
              <div
                key={entry.levelKey}
                onClick={() => handleOpenEntry(entry)}
                className="panel-surface group flex cursor-pointer items-center justify-between gap-3 rounded-md p-3.5 transition hover:border-zinc-500"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-rose-400">
                      {entry.position !== null ? `#${entry.position}` : entry.difficultyLabel}
                    </span>
                    <h4 className="text-sm font-bold text-white group-hover:text-rose-400">
                      {entry.name}
                    </h4>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    <span className="font-mono text-amber-300">{entry.percent}%</span>
                    {entry.bestRun && <span>• Run: {entry.bestRun}</span>}
                    {entry.attempts && (
                      <span>• {entry.attempts.toLocaleString()} atts</span>
                    )}
                    {entry.personalEnjoyment && (
                      <span>• {entry.personalEnjoyment}/10</span>
                    )}
                  </div>
                </div>
                <CopyIdButton levelId={entry.level_id} compact />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
