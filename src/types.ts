export type DemonCategory = 'extreme-classic' | 'extreme-platformer' | 'non-extreme';

export type NonExtremeTier =
  | 'Easy Demon'
  | 'Medium Demon'
  | 'Hard Demon'
  | 'Insane Demon';

export interface DemonLevel {
  id: string;
  name: string;
  position: number | null;
  points: number;
  status: string;
  requires_raw_footage?: boolean;
  level_id: number;
  two_player: boolean;
  tags: string[];
  description: string | null;
  song: number | null;
  edel_enjoyment: number | null;
  is_edel_pending?: boolean;
  gddl_tier: number | null;
  nlw_tier: string | null;
  category: DemonCategory;
  difficultyLabel: string;
  creatorName?: string;
}

export interface AredlVerification {
  id: string;
  submitted_by?: {
    id: string;
    username: string;
    global_name?: string | null;
  };
  video_url?: string | null;
  mobile?: boolean;
}

export interface AredlLevelDetail extends DemonLevel {
  publisher?: {
    id: string;
    username: string;
    global_name?: string | null;
  } | null;
  verifications?: AredlVerification[];
  creators?: Array<{
    id: string;
    username: string;
    global_name?: string | null;
  }>;
}

export type ProgressStatus = 'not_started' | 'in_progress' | 'beaten' | 'wishlist' | 'dropped';

export interface LevelProgressEntry {
  levelKey: string;
  id: string;
  level_id: number;
  name: string;
  category: DemonCategory;
  difficultyLabel: string;
  position: number | null;
  points: number;
  tags: string[];
  status: ProgressStatus;
  percent: number;
  bestRun?: string;
  attempts?: number;
  personalEnjoyment?: number;
  updatedAt: string;
}

export interface UserProfile {
  username: string;
  hardestName: string;
  hardestAttempts: number | null;
  entries: Record<string, LevelProgressEntry>;
}

export type GoalPacing = 'comfort' | 'slight_step' | 'new_hardest' | 'big_jump';

export interface RecommenderInput {
  mode: 'extreme-classic' | 'extreme-platformer' | 'non-extreme' | 'any';
  hardestType: 'aredl' | 'non-extreme';
  hardestLevelId: string | null;
  hardestNonExtremeTier: 'None' | NonExtremeTier;
  hardestAttempts: number;
  goalPacing: GoalPacing;
  targetNonExtremeTier: 'Any' | NonExtremeTier;
  desiredTags: string[];
  avoidTags: string[];
  minEnjoyment: number;
  excludeTwoPlayer: boolean;
  excludeLegacy: boolean;
}

export interface RecommendedResult {
  level: DemonLevel;
  score: number;
  matchReasons: string[];
  matchedTags: string[];
  pacingNote: string;
}
