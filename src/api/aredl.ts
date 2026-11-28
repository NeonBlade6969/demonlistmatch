import { AredlLevelDetail, DemonCategory, DemonLevel } from '../types';

const BASE_URL = 'https://api.aredl.net/v2/api';

interface RawAredlLevel {
  id: string;
  name: string;
  position: number;
  publisher_id?: string;
  points: number;
  status: string;
  requires_raw_footage?: boolean;
  level_id: number;
  two_player: boolean;
  tags: string[] | null;
  description: string | null;
  song: number | null;
  edel_enjoyment: number | null;
  is_edel_pending?: boolean;
  gddl_tier: number | null;
  nlw_tier: string | null;
}

const memoryCache: {
  classic?: DemonLevel[];
  platformer?: DemonLevel[];
  details: Record<string, AredlLevelDetail>;
} = {
  details: {},
};

function mapRawLevel(raw: RawAredlLevel, category: DemonCategory): DemonLevel {
  return {
    id: raw.id,
    name: raw.name,
    position: raw.position ?? null,
    points: raw.points ?? 0,
    status: raw.status ?? 'MainList',
    requires_raw_footage: raw.requires_raw_footage,
    level_id: raw.level_id,
    two_player: Boolean(raw.two_player),
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    description: raw.description ?? null,
    song: raw.song ?? null,
    edel_enjoyment: raw.edel_enjoyment ?? null,
    is_edel_pending: raw.is_edel_pending,
    gddl_tier: raw.gddl_tier ?? null,
    nlw_tier: raw.nlw_tier ?? null,
    category,
    difficultyLabel:
      category === 'extreme-platformer' ? 'Extreme Demon (Platformer)' : 'Extreme Demon',
  };
}

export async function fetchAredlClassicLevels(): Promise<DemonLevel[]> {
  if (memoryCache.classic) return memoryCache.classic;
  const res = await fetch(`${BASE_URL}/aredl/levels`);
  if (!res.ok) {
    throw new Error(`AREDL API error (${res.status}) while fetching classic levels`);
  }
  const data: RawAredlLevel[] = await res.json();
  const mapped = data
    .map((item) => mapRawLevel(item, 'extreme-classic'))
    .sort((a, b) => (a.position ?? 99999) - (b.position ?? 99999));
  memoryCache.classic = mapped;
  return mapped;
}

export async function fetchAredlPlatformerLevels(): Promise<DemonLevel[]> {
  if (memoryCache.platformer) return memoryCache.platformer;
  const res = await fetch(`${BASE_URL}/arepl/levels`);
  if (!res.ok) {
    throw new Error(`AREDL API error (${res.status}) while fetching platformer levels`);
  }
  const data: RawAredlLevel[] = await res.json();
  const mapped = data
    .map((item) => mapRawLevel(item, 'extreme-platformer'))
    .sort((a, b) => (a.position ?? 99999) - (b.position ?? 99999));
  memoryCache.platformer = mapped;
  return mapped;
}

export async function fetchAredlLevelDetail(level: DemonLevel): Promise<AredlLevelDetail> {
  const cacheKey = `${level.category}:${level.id}`;
  if (memoryCache.details[cacheKey]) return memoryCache.details[cacheKey];

  if (level.category === 'non-extreme') {
    const detail: AredlLevelDetail = {
      ...level,
      publisher: level.creatorName
        ? { id: 'local', username: level.creatorName, global_name: level.creatorName }
        : null,
      verifications: [],
      creators: level.creatorName
        ? [{ id: 'local', username: level.creatorName, global_name: level.creatorName }]
        : [],
    };
    memoryCache.details[cacheKey] = detail;
    return detail;
  }

  const endpoint = level.category === 'extreme-platformer' ? 'arepl' : 'aredl';
  const [detailRes, creatorsRes] = await Promise.all([
    fetch(`${BASE_URL}/${endpoint}/levels/${level.id}`),
    fetch(`${BASE_URL}/${endpoint}/levels/${level.id}/creators`).catch(() => null),
  ]);

  if (!detailRes.ok) {
    return { ...level };
  }

  const rawDetail = await detailRes.json();
  let creators = undefined;
  if (creatorsRes && creatorsRes.ok) {
    try {
      creators = await creatorsRes.json();
    } catch {
      creators = undefined;
    }
  }

  const detail: AredlLevelDetail = {
    ...level,
    ...mapRawLevel(rawDetail, level.category),
    publisher: rawDetail.publisher ?? null,
    verifications: Array.isArray(rawDetail.verifications) ? rawDetail.verifications : [],
    creators: Array.isArray(creators) ? creators : undefined,
  };

  memoryCache.details[cacheKey] = detail;
  return detail;
}
