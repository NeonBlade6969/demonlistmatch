import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, ExternalLink, Music, Play, Users } from 'lucide-react';
import { fetchAredlLevelDetail } from '../api/aredl';
import {
  AredlLevelDetail,
  DemonLevel,
  LevelProgressEntry,
  ProgressStatus,
} from '../types';
import { CopyIdButton } from './CopyIdButton';

interface LevelDetailViewProps {
  level: DemonLevel;
  backLabel: string;
  onBack: () => void;
  existingEntry?: LevelProgressEntry;
  onSaveProgress: (level: DemonLevel, update: Partial<LevelProgressEntry>) => void;
}

const STATUS_OPTIONS: Array<{ value: ProgressStatus; label: string; activeClass: string }> = [
  {
    value: 'not_started',
    label: 'Not Started',
    activeClass: 'border-zinc-500 bg-zinc-800 text-white',
  },
  {
    value: 'wishlist',
    label: 'Wishlist',
    activeClass: 'border-blue-500 bg-blue-600/20 text-blue-200',
  },
  {
    value: 'in_progress',
    label: 'In Progress',
    activeClass: 'border-amber-500 bg-amber-600/20 text-amber-200',
  },
  {
    value: 'beaten',
    label: 'Beaten',
    activeClass: 'border-emerald-500 bg-emerald-600/20 text-emerald-200',
  },
  {
    value: 'dropped',
    label: 'Dropped',
    activeClass: 'border-rose-500 bg-rose-600/20 text-rose-200',
  },
];

export const LevelDetailView: React.FC<LevelDetailViewProps> = ({
  level,
  backLabel,
  onBack,
  existingEntry,
  onSaveProgress,
}) => {
  const [detail, setDetail] = useState<AredlLevelDetail>(level);
  const [loading, setLoading] = useState(level.category !== 'non-extreme');

  const [status, setStatus] = useState<ProgressStatus>(
    existingEntry?.status ?? 'not_started'
  );
  const [percent, setPercent] = useState<number>(existingEntry?.percent ?? 0);
  const [bestRun, setBestRun] = useState<string>(existingEntry?.bestRun ?? '');
  const [attempts, setAttempts] = useState<string>(
    existingEntry?.attempts ? String(existingEntry.attempts) : ''
  );
  const [personalEnjoyment, setPersonalEnjoyment] = useState<number>(
    existingEntry?.personalEnjoyment ?? 8
  );
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(level.category !== 'non-extreme');
    fetchAredlLevelDetail(level)
      .then((res) => {
        if (active) {
          setDetail(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [level]);

  useEffect(() => {
    setStatus(existingEntry?.status ?? 'not_started');
    setPercent(existingEntry?.percent ?? 0);
    setBestRun(existingEntry?.bestRun ?? '');
    setAttempts(existingEntry?.attempts ? String(existingEntry.attempts) : '');
    setPersonalEnjoyment(existingEntry?.personalEnjoyment ?? 8);
  }, [existingEntry, level.id]);

  const handleSave = (nextStatus?: ProgressStatus, nextPercent?: number) => {
    const finalStatus = nextStatus ?? status;
    const finalPercent =
      finalStatus === 'beaten' ? 100 : (nextPercent ?? percent);

    if (nextStatus) setStatus(nextStatus);
    if (finalStatus === 'beaten') setPercent(100);

    onSaveProgress(detail, {
      status: finalStatus,
      percent: finalPercent,
      bestRun: bestRun.trim() || undefined,
      attempts: attempts ? Number(attempts) : undefined,
      personalEnjoyment,
    });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1800);
  };

  const verificationVideo = detail.verifications?.find((v) => v.video_url)?.video_url;
  const aredlUrl =
    detail.category === 'extreme-platformer' || detail.category === 'extreme-classic'
      ? `https://aredl.net/list/${detail.level_id}`
      : null;

  const creatorNames =
    detail.creators && detail.creators.length > 0
      ? detail.creators.map((c) => c.global_name || c.username).join(', ')
      : detail.publisher?.global_name ||
        detail.publisher?.username ||
        detail.creatorName ||
        'Unknown';

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded border border-[#2d333e] bg-[#16191f] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-500 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {backLabel}
      </button>

      <div className="panel-surface rounded-md p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {detail.position !== null ? (
                <span className="rounded bg-rose-600/20 px-2 py-0.5 font-mono font-bold text-rose-400">
                  #{detail.position} AREDL
                </span>
              ) : (
                <span className="rounded bg-[#22262f] px-2 py-0.5 font-semibold text-zinc-200">
                  {detail.difficultyLabel}
                </span>
              )}
              <span className="rounded bg-[#22262f] px-2 py-0.5 text-zinc-300">
                {detail.status === 'MainList'
                  ? 'Main List'
                  : detail.status === 'Legacy'
                  ? 'Legacy List'
                  : detail.difficultyLabel}
              </span>
              {detail.nlw_tier && (
                <span className="rounded bg-[#22262f] px-2 py-0.5 text-zinc-300">
                  NLW: {detail.nlw_tier}
                </span>
              )}
              {detail.two_player && (
                <span className="rounded bg-amber-950/60 px-2 py-0.5 text-amber-300">
                  2-Player
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              {detail.name}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-zinc-400" />
                By <strong className="text-zinc-200">{creatorNames}</strong>
              </span>
              {detail.song && (
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Music className="h-3.5 w-3.5 text-zinc-400" />
                  Song ID: {detail.song}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CopyIdButton levelId={detail.level_id} />
            {verificationVideo && (
              <a
                href={verificationVideo}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded border border-[#303642] bg-[#1e222b] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500 hover:text-white"
              >
                <Play className="h-3.5 w-3.5" />
                Verification
              </a>
            )}
            {aredlUrl && (
              <a
                href={aredlUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded border border-[#303642] bg-[#1e222b] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500 hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                AREDL
              </a>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded border border-[#262b34] bg-[#101216] p-3">
            <div className="text-[11px] text-zinc-500">AREDL Points</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-rose-400">
              {detail.points > 0 ? detail.points.toLocaleString() : '—'}
            </div>
          </div>
          <div className="rounded border border-[#262b34] bg-[#101216] p-3">
            <div className="text-[11px] text-zinc-500">EDEL Enjoyment</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-zinc-100">
              {detail.edel_enjoyment !== null ? `${detail.edel_enjoyment}/100` : 'Pending'}
            </div>
          </div>
          <div className="rounded border border-[#262b34] bg-[#101216] p-3">
            <div className="text-[11px] text-zinc-500">GDDL Tier</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-zinc-100">
              {detail.gddl_tier !== null ? `Tier ${detail.gddl_tier}` : 'Unrated'}
            </div>
          </div>
          <div className="rounded border border-[#262b34] bg-[#101216] p-3">
            <div className="text-[11px] text-zinc-500">GD Level ID</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-zinc-100">
              {detail.level_id}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="panel-surface rounded-md p-5 lg:col-span-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-200">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />
            Level Overview
          </div>

          {loading ? (
            <div className="mt-3 h-16 animate-pulse rounded bg-[#1d212a]" />
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              {detail.description ||
                'No official AREDL description is available for this level yet. Check the gameplay tags below for mechanics and pacing.'}
            </p>
          )}

          <div className="mt-5">
            <div className="mb-2 text-xs font-semibold text-zinc-400">
              Gameplay &amp; Mechanic Tags
            </div>
            {detail.tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {detail.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-[#2d333e] bg-[#1c2028] px-2.5 py-1 text-xs text-zinc-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-500">No tags listed.</p>
            )}
          </div>

          {detail.edel_enjoyment !== null && (
            <div className="mt-5 rounded border border-[#262b34] bg-[#101216] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">EDEL Enjoyment Rating</span>
                <span className="font-mono font-semibold text-rose-400">
                  {detail.edel_enjoyment}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#22262f]">
                <div
                  className="h-full rounded-full bg-rose-500"
                  style={{ width: `${Math.min(100, Math.max(4, detail.edel_enjoyment))}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="panel-surface rounded-md p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-200">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-500" />
              Your Progress
            </div>
            {savedFeedback && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                <Check className="h-3.5 w-3.5" />
                Saved
              </span>
            )}
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs text-zinc-400">Status</label>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSave(opt.value)}
                    className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
                      status === opt.value
                        ? opt.activeClass
                        : 'border-[#2d333e] bg-[#101216] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label className="text-zinc-400">Progress %</label>
                <span className="font-mono font-semibold text-rose-400">
                  {status === 'beaten' ? 100 : percent}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={status === 'beaten' ? 100 : percent}
                onChange={(e) => setPercent(Number(e.target.value))}
                className="w-full accent-rose-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Best Run</label>
                <input
                  type="text"
                  value={bestRun}
                  onChange={(e) => setBestRun(e.target.value)}
                  placeholder="42-100%"
                  className="w-full rounded border border-[#2d333e] bg-[#101216] px-2.5 py-1.5 text-xs text-white placeholder-zinc-600 focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Attempts</label>
                <input
                  type="number"
                  min={0}
                  value={attempts}
                  onChange={(e) => setAttempts(e.target.value)}
                  placeholder="2500"
                  className="w-full rounded border border-[#2d333e] bg-[#101216] px-2.5 py-1.5 text-xs text-white placeholder-zinc-600 focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label className="text-zinc-400">Personal Enjoyment</label>
                <span className="font-mono font-semibold text-zinc-200">
                  {personalEnjoyment}/10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={personalEnjoyment}
                onChange={(e) => setPersonalEnjoyment(Number(e.target.value))}
                className="w-full accent-rose-500"
              />
            </div>

            <button
              type="button"
              onClick={() => handleSave()}
              className="w-full rounded bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500"
            >
              Save to Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
