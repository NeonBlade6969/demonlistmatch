import { useEffect, useMemo, useState } from 'react';
import {
  Cookie,
  Layers,
  List,
  Menu,
  Package,
  SlidersHorizontal,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  fetchAredlClassicLevels,
  fetchAredlPlatformerLevels,
} from './api/aredl';
import { CookieBanner } from './components/CookieBanner';
import { DemonlistView } from './components/DemonlistView';
import { LevelDetailView } from './components/LevelDetailView';
import { PacksView } from './components/PacksView';
import { ProfileView } from './components/ProfileView';
import { RecommenderView } from './components/RecommenderView';
import { NON_EXTREME_DEMONS } from './data/nonExtremeDemons';
import { DemonCategory, DemonLevel, LevelProgressEntry, UserProfile } from './types';
import {
  clearProfileCookies,
  CookieConsentState,
  DEFAULT_PROFILE,
  getCookieConsent,
  loadProfileFromCookies,
  saveProfileToCookies,
  setCookieConsent,
} from './utils/cookies';

type ActiveTab = 'recommender' | 'packs' | 'demonlist' | 'profile';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('recommender');
  const [demonlistCategory, setDemonlistCategory] =
    useState<DemonCategory>('extreme-classic');
  const [selectedLevel, setSelectedLevel] = useState<DemonLevel | null>(null);
  const [returnTab, setReturnTab] = useState<ActiveTab>('recommender');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [classicLevels, setClassicLevels] = useState<DemonLevel[]>([]);
  const [platformerLevels, setPlatformerLevels] = useState<DemonLevel[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [consent, setConsent] = useState<CookieConsentState>(() => getCookieConsent());
  const [profile, setProfile] = useState<UserProfile>(() => loadProfileFromCookies());

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([fetchAredlClassicLevels(), fetchAredlPlatformerLevels()])
      .then(([classic, plat]) => {
        if (!mounted) return;
        setClassicLevels(classic);
        setPlatformerLevels(plat);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setApiError(
          err instanceof Error ? err.message : 'Failed to load AREDL API data.'
        );
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const allLevels = useMemo(
    () => [...classicLevels, ...platformerLevels, ...NON_EXTREME_DEMONS],
    [classicLevels, platformerLevels]
  );

  const updateProfile = (updater: (prev: UserProfile) => UserProfile) => {
    setProfile((prev) => {
      const next = updater(prev);
      if (consent === 'accepted') {
        saveProfileToCookies(next);
      }
      return next;
    });
  };

  const handleAcceptCookies = () => {
    setCookieConsent('accepted');
    setConsent('accepted');
    saveProfileToCookies(profile);
  };

  const handleDeclineCookies = () => {
    setCookieConsent('declined');
    setConsent('declined');
  };

  const handleSaveLevelProgress = (
    level: DemonLevel,
    update: Partial<LevelProgressEntry>
  ) => {
    const levelKey = `${level.category}:${level.id}`;
    updateProfile((prev) => {
      const existing = prev.entries[levelKey];
      const nextEntry: LevelProgressEntry = {
        levelKey,
        id: level.id,
        level_id: level.level_id,
        name: level.name,
        category: level.category,
        difficultyLabel: level.difficultyLabel,
        position: level.position,
        points: level.points,
        tags: level.tags,
        status: update.status ?? existing?.status ?? 'not_started',
        percent: update.percent ?? existing?.percent ?? 0,
        bestRun: update.bestRun !== undefined ? update.bestRun : existing?.bestRun,
        attempts: update.attempts !== undefined ? update.attempts : existing?.attempts,
        personalEnjoyment:
          update.personalEnjoyment !== undefined
            ? update.personalEnjoyment
            : existing?.personalEnjoyment,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        entries: {
          ...prev.entries,
          [levelKey]: nextEntry,
        },
      };
    });
  };

  const handleQuickTag = (
    level: DemonLevel,
    status: LevelProgressEntry['status']
  ) => {
    handleSaveLevelProgress(level, {
      status,
      percent: status === 'beaten' ? 100 : status === 'in_progress' ? 50 : 0,
    });
  };

  const handleSelectLevel = (level: DemonLevel, fromTab: ActiveTab) => {
    setReturnTab(fromTab);
    setSelectedLevel(level);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateTo = (tab: ActiveTab, category?: DemonCategory) => {
    setSelectedLevel(null);
    setActiveTab(tab);
    if (category) setDemonlistCategory(category);
    setMobileMenuOpen(false);
  };

  const trackedCount = useMemo(
    () =>
      Object.values(profile.entries).filter((e) => e.status !== 'not_started')
        .length,
    [profile.entries]
  );

  const backLabel =
    returnTab === 'recommender'
      ? 'Back to Recommender'
      : returnTab === 'packs'
      ? 'Back to Packs'
      : returnTab === 'demonlist'
      ? 'Back to Demonlist'
      : 'Back to My Profile';

  const pageTitle = selectedLevel
    ? selectedLevel.name
    : activeTab === 'recommender'
    ? 'Recommender'
    : activeTab === 'packs'
    ? 'Recommendation Packs'
    : activeTab === 'profile'
    ? 'My Profile'
    : demonlistCategory === 'extreme-classic'
    ? 'Classic Extremes'
    : demonlistCategory === 'extreme-platformer'
    ? 'Platformer List'
    : 'Easy–Insane Demons';

  const navBtnClass = (isActive: boolean) =>
    `flex w-full items-center justify-between rounded px-2.5 py-2 text-xs font-medium transition ${
      isActive
        ? 'bg-[#242933] text-white'
        : 'text-zinc-400 hover:bg-[#1c2028] hover:text-zinc-200'
    }`;

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b border-[#242932] px-4">
        <button
          type="button"
          onClick={() => navigateTo('recommender')}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="inline-block h-5 w-5 rounded bg-rose-600 text-center font-mono text-xs font-bold leading-5 text-white">
            D
          </span>
          <span className="text-sm font-bold tracking-tight text-white">
            DemonListMatch
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="text-zinc-400 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="border-b border-[#242932] bg-[#181b22] px-4 py-2.5">
        <div className="text-[11px] text-zinc-400">Geometry Dash</div>
        <div className="text-xs font-semibold text-zinc-100">AREDL v2 Tracker</div>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        <div>
          <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Tools
          </div>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => navigateTo('recommender')}
              className={navBtnClass(activeTab === 'recommender' && !selectedLevel)}
            >
              <span className="flex items-center gap-2.5">
                <SlidersHorizontal className="h-4 w-4 text-zinc-400" />
                <span>Recommender</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('packs')}
              className={navBtnClass(activeTab === 'packs' && !selectedLevel)}
            >
              <span className="flex items-center gap-2.5">
                <Package className="h-4 w-4 text-zinc-400" />
                <span>Recommendation Packs</span>
              </span>
            </button>
          </div>
        </div>

        <div>
          <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Demonlist
          </div>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => navigateTo('demonlist', 'extreme-classic')}
              className={navBtnClass(
                activeTab === 'demonlist' &&
                  demonlistCategory === 'extreme-classic' &&
                  !selectedLevel
              )}
            >
              <span className="flex items-center gap-2.5">
                <Trophy className="h-4 w-4 text-zinc-400" />
                <span>Classic Extremes</span>
              </span>
              {classicLevels.length > 0 && (
                <span className="font-mono text-[10px] text-zinc-500">
                  {classicLevels.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigateTo('demonlist', 'extreme-platformer')}
              className={navBtnClass(
                activeTab === 'demonlist' &&
                  demonlistCategory === 'extreme-platformer' &&
                  !selectedLevel
              )}
            >
              <span className="flex items-center gap-2.5">
                <Layers className="h-4 w-4 text-zinc-400" />
                <span>Platformer List</span>
              </span>
              {platformerLevels.length > 0 && (
                <span className="font-mono text-[10px] text-zinc-500">
                  {platformerLevels.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigateTo('demonlist', 'non-extreme')}
              className={navBtnClass(
                activeTab === 'demonlist' &&
                  demonlistCategory === 'non-extreme' &&
                  !selectedLevel
              )}
            >
              <span className="flex items-center gap-2.5">
                <List className="h-4 w-4 text-zinc-400" />
                <span>Easy–Insane</span>
              </span>
              <span className="font-mono text-[10px] text-zinc-500">
                {NON_EXTREME_DEMONS.length}
              </span>
            </button>
          </div>
        </div>

        <div>
          <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Account
          </div>
          <button
            type="button"
            onClick={() => navigateTo('profile')}
            className={navBtnClass(activeTab === 'profile' && !selectedLevel)}
          >
            <span className="flex items-center gap-2.5">
              <User className="h-4 w-4 text-zinc-400" />
              <span>My Profile</span>
            </span>
            {trackedCount > 0 && (
              <span className="rounded bg-[#2b303b] px-1.5 py-0.5 font-mono text-[10px] text-zinc-200">
                {trackedCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="border-t border-[#242932] px-4 py-3 text-[11px] text-zinc-500">
        API: <span className="text-zinc-300">api.aredl.net/v2</span>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#0f1115]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 border-r border-[#242932] bg-[#14171c] lg:block">
        <SidebarContent />
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-60 border-r border-[#242932] bg-[#14171c]">
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex flex-1 flex-col lg:pl-56">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#242932] bg-[#12151a]/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded border border-[#2d333e] bg-[#181c22] p-1.5 text-zinc-300 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <span className="hidden sm:inline">DemonListMatch</span>
              <span className="hidden sm:inline text-zinc-600">/</span>
              <span className="font-medium text-zinc-100">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {consent === 'declined' && (
              <button
                type="button"
                onClick={handleAcceptCookies}
                className="inline-flex items-center gap-1.5 rounded border border-amber-500/30 bg-amber-950/30 px-2.5 py-1 text-xs text-amber-200 hover:bg-amber-950/50"
              >
                <Cookie className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Enable Cookies</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigateTo('profile')}
              className="inline-flex items-center gap-2 rounded border border-[#2d333e] bg-[#181c22] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-500 hover:text-white"
            >
              <User className="h-3.5 w-3.5 text-zinc-400" />
              <span>{profile.username}</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6">
          {apiError && (
            <div className="mb-5 rounded border border-rose-500/40 bg-rose-950/30 p-3.5 text-xs text-rose-200">
              Could not reach AREDL API ({apiError}). Non-extreme demons are still available.
            </div>
          )}

          {selectedLevel ? (
            <LevelDetailView
              level={selectedLevel}
              backLabel={backLabel}
              onBack={() => {
                setSelectedLevel(null);
                setActiveTab(returnTab);
              }}
              existingEntry={
                profile.entries[`${selectedLevel.category}:${selectedLevel.id}`]
              }
              onSaveProgress={handleSaveLevelProgress}
            />
          ) : activeTab === 'recommender' ? (
            <RecommenderView
              allLevels={allLevels}
              loading={loading}
              userEntries={profile.entries}
              onSelectLevel={(lvl) => handleSelectLevel(lvl, 'recommender')}
              onQuickTag={handleQuickTag}
              onHardestUpdate={(name, attempts) =>
                updateProfile((p) => ({
                  ...p,
                  hardestName: name,
                  hardestAttempts: attempts,
                }))
              }
            />
          ) : activeTab === 'packs' ? (
            <PacksView
              allLevels={allLevels}
              loading={loading}
              profile={profile}
              onSelectLevel={(lvl) => handleSelectLevel(lvl, 'packs')}
            />
          ) : activeTab === 'demonlist' ? (
            <DemonlistView
              classicLevels={classicLevels}
              platformerLevels={platformerLevels}
              nonExtremeLevels={NON_EXTREME_DEMONS}
              activeCategory={demonlistCategory}
              onCategoryChange={setDemonlistCategory}
              loading={loading}
              userEntries={profile.entries}
              onSelectLevel={(lvl) => handleSelectLevel(lvl, 'demonlist')}
            />
          ) : (
            <ProfileView
              profile={profile}
              allLevels={allLevels}
              consent={consent}
              onAcceptCookies={handleAcceptCookies}
              onUpdateUsername={(username) =>
                updateProfile((p) => ({ ...p, username }))
              }
              onClearProfile={() => {
                clearProfileCookies();
                setProfile({ ...DEFAULT_PROFILE, entries: {} });
              }}
              onSelectLevel={(lvl) => handleSelectLevel(lvl, 'profile')}
            />
          )}
        </main>
      </div>

      <CookieBanner
        consent={consent}
        onAccept={handleAcceptCookies}
        onDecline={handleDeclineCookies}
      />
    </div>
  );
}

export default App;
