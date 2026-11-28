import {
  DemonLevel,
  GoalPacing,
  LevelProgressEntry,
  NonExtremeTier,
  RecommendedResult,
  RecommenderInput,
} from '../types';

export const GAMEMODE_TAGS = [
  'Wave',
  'Ship',
  'Cube',
  'Ball',
  'UFO',
  'Robot',
  'Spider',
  'New Swing',
  'Old Swing',
  'Duals',
  '2P',
];

export const GAMEPLAY_TAGS = [
  'Nerve Control',
  'High CPS',
  'Flow',
  'Timings',
  'Fast-Paced',
  'Slow-Paced',
  'Clicksync',
  'Learny',
  'Memory',
  'Chokepoints',
  'Circles',
  'Bossfight',
  'Overall',
  'Unbalanced',
  'Gimmicky',
];

export const LENGTH_TAGS = ['Medium', 'Long', 'XL', 'XXL', 'XXL+'];

const NON_EXTREME_TIER_ORDER: Record<'None' | NonExtremeTier, number> = {
  None: 0,
  'Easy Demon': 1,
  'Medium Demon': 2,
  'Hard Demon': 3,
  'Insane Demon': 4,
};

function getAttemptMultiplier(attempts: number): number {
  if (attempts <= 1500) return 1.35;
  if (attempts <= 4000) return 1.1;
  if (attempts <= 10000) return 0.95;
  if (attempts <= 20000) return 0.8;
  return 0.65;
}

function getPacingOffsetRatio(pacing: GoalPacing, attempts: number): number {
  const mult = getAttemptMultiplier(attempts);
  switch (pacing) {
    case 'comfort':
      return -0.15;
    case 'slight_step':
      return 0.08 * mult;
    case 'new_hardest':
      return 0.22 * mult;
    case 'big_jump':
      return 0.42 * mult;
  }
}

export function computeRecommendations(
  allLevels: DemonLevel[],
  input: RecommenderInput,
  userEntries: Record<string, LevelProgressEntry>
): RecommendedResult[] {
  const beatenIds = new Set(
    Object.values(userEntries)
      .filter((e) => e.status === 'beaten' || e.status === 'dropped')
      .map((e) => `${e.category}:${e.id}`)
  );

  let pool = allLevels.filter((lvl) => {
    if (beatenIds.has(`${lvl.category}:${lvl.id}`)) return false;
    if (input.hardestType === 'aredl' && lvl.id === input.hardestLevelId) return false;
    if (input.mode !== 'any' && lvl.category !== input.mode) return false;
    if (input.excludeTwoPlayer && lvl.two_player) return false;
    if (input.excludeLegacy && lvl.status === 'Legacy') return false;
    if (input.minEnjoyment > 0 && lvl.edel_enjoyment !== null && lvl.edel_enjoyment < input.minEnjoyment) {
      return false;
    }
    if (input.avoidTags.some((t) => lvl.tags.includes(t))) return false;
    if (
      lvl.category === 'non-extreme' &&
      input.targetNonExtremeTier !== 'Any' &&
      lvl.difficultyLabel !== input.targetNonExtremeTier
    ) {
      return false;
    }
    return true;
  });

  if (pool.length === 0) {
    pool = allLevels.filter((lvl) => {
      if (beatenIds.has(`${lvl.category}:${lvl.id}`)) return false;
      if (input.mode !== 'any' && lvl.category !== input.mode) return false;
      return true;
    });
  }

  const classicList = allLevels.filter((l) => l.category === 'extreme-classic');
  const maxClassicPos = classicList.length || 1672;
  const platList = allLevels.filter((l) => l.category === 'extreme-platformer');
  const maxPlatPos = platList.length || 213;

  const hardestLevel =
    input.hardestType === 'aredl'
      ? allLevels.find((l) => l.id === input.hardestLevelId) ?? null
      : null;

  const offsetRatio = getPacingOffsetRatio(input.goalPacing, input.hardestAttempts);

  let targetClassicPos = maxClassicPos * 0.92;
  let targetPlatPos = maxPlatPos * 0.9;

  if (hardestLevel && hardestLevel.position) {
    if (hardestLevel.category === 'extreme-classic') {
      targetClassicPos = Math.max(
        1,
        Math.min(maxClassicPos, Math.round(hardestLevel.position * (1 - offsetRatio)))
      );
    } else if (hardestLevel.category === 'extreme-platformer') {
      targetPlatPos = Math.max(
        1,
        Math.min(maxPlatPos, Math.round(hardestLevel.position * (1 - offsetRatio)))
      );
    }
  } else {
    const tierVal = NON_EXTREME_TIER_ORDER[input.hardestNonExtremeTier];
    if (tierVal >= 4) {
      targetClassicPos = Math.round(maxClassicPos * (input.goalPacing === 'big_jump' ? 0.65 : 0.9));
    } else {
      targetClassicPos = Math.round(maxClassicPos * 0.96);
    }
  }

  const targetTierNum = (() => {
    if (input.targetNonExtremeTier !== 'Any') {
      return NON_EXTREME_TIER_ORDER[input.targetNonExtremeTier];
    }
    const base = NON_EXTREME_TIER_ORDER[input.hardestNonExtremeTier];
    if (input.goalPacing === 'comfort') return Math.max(1, base);
    if (input.goalPacing === 'slight_step') return Math.min(4, base + 1);
    if (input.goalPacing === 'new_hardest') return Math.min(4, base + 1);
    return Math.min(4, base + 2);
  })();

  const scored: RecommendedResult[] = pool.map((lvl) => {
    let score = 50;
    const matchReasons: string[] = [];
    const matchedTags = input.desiredTags.filter((t) => lvl.tags.includes(t));

    if (input.desiredTags.length > 0) {
      const tagRatio = matchedTags.length / input.desiredTags.length;
      score += tagRatio * 36;
      if (matchedTags.length > 0) {
        matchReasons.push(`Matches ${matchedTags.length}/${input.desiredTags.length} requested tags`);
      }
    } else {
      score += 15;
    }

    let pacingNote = '';
    if (lvl.category === 'extreme-classic' && lvl.position) {
      const dist = Math.abs(lvl.position - targetClassicPos);
      const normDist = dist / maxClassicPos;
      const diffScore = Math.max(0, 32 * (1 - normDist * 3.2));
      score += diffScore;

      if (hardestLevel && hardestLevel.position && hardestLevel.category === 'extreme-classic') {
        const delta = hardestLevel.position - lvl.position;
        if (delta > 0) {
          pacingNote = `${delta} spots harder than ${hardestLevel.name}`;
        } else if (delta < 0) {
          pacingNote = `${Math.abs(delta)} spots easier than ${hardestLevel.name}`;
        } else {
          pacingNote = `Same rank range as ${hardestLevel.name}`;
        }
      } else {
        pacingNote = `Ranked #${lvl.position} on AREDL`;
      }
    } else if (lvl.category === 'extreme-platformer' && lvl.position) {
      const dist = Math.abs(lvl.position - targetPlatPos);
      const normDist = dist / maxPlatPos;
      score += Math.max(0, 32 * (1 - normDist * 3.0));
      pacingNote = `Ranked #${lvl.position} on Platformer List`;
    } else if (lvl.category === 'non-extreme') {
      const lvlTier = NON_EXTREME_TIER_ORDER[lvl.difficultyLabel as NonExtremeTier] ?? 2;
      const tierDist = Math.abs(lvlTier - targetTierNum);
      score += Math.max(0, 32 - tierDist * 14);
      pacingNote = `${lvl.difficultyLabel} (GDDL Tier ${lvl.gddl_tier ?? '?'})`;
    }

    if (lvl.edel_enjoyment !== null) {
      score += (lvl.edel_enjoyment / 100) * 14;
      if (lvl.edel_enjoyment >= 80) {
        matchReasons.push(`High EDEL enjoyment (${lvl.edel_enjoyment}/100)`);
      }
    } else {
      score += 6;
    }

    if (input.hardestAttempts <= 2000 && input.goalPacing !== 'comfort') {
      matchReasons.push('Tuned for fast learner attempt pace');
    } else if (input.hardestAttempts >= 12000) {
      matchReasons.push('Paced to avoid burnout');
    }

    if (pacingNote) {
      matchReasons.unshift(pacingNote);
    }

    const clampedScore = Math.min(99, Math.max(12, Math.round(score)));

    return {
      level: lvl,
      score: clampedScore,
      matchReasons,
      matchedTags,
      pacingNote,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 6);
}
