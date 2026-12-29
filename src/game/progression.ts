import type {
  AIDifficulty,
  AchievementId,
  AvatarOption,
  GameMode,
  Player,
  PlayerProfile,
  RewardSummary,
} from './types';

export const PROFILE_STORAGE_KEY = 'maze-master-profile-v2';

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: 'crown', label: 'Monarch', primary: '#d4a652', accent: '#3b82f6' },
  { id: 'knight', label: 'Sentinel', primary: '#60a5fa', accent: '#1e3a8a' },
  { id: 'phoenix', label: 'Phoenix', primary: '#f87171', accent: '#991b1b' },
  { id: 'compass', label: 'Navigator', primary: '#34d399', accent: '#065f46' },
  { id: 'owl', label: 'Tactician', primary: '#a78bfa', accent: '#4c1d95' },
  { id: 'shield', label: 'Guardian', primary: '#fbbf24', accent: '#78350f' },
  { id: 'star', label: 'Voyager', primary: '#38bdf8', accent: '#0c4a6e' },
  { id: 'flame', label: 'Blaze', primary: '#fb923c', accent: '#7c2d12' },
];

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  xpBonus: number;
  coinBonus: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_victory',
    title: 'First Victory',
    description: 'Win your first match in any mode.',
    xpBonus: 40,
    coinBonus: 25,
  },
  {
    id: 'maze_master',
    title: 'Maze Master',
    description: 'Win 5 total matches across your career.',
    xpBonus: 120,
    coinBonus: 80,
  },
  {
    id: 'wall_strategist',
    title: 'Wall Strategist',
    description: 'Place 20 walls total or 6+ walls in a victory.',
    xpBonus: 80,
    coinBonus: 50,
  },
  {
    id: 'ai_challenger',
    title: 'AI Challenger',
    description: 'Defeat the AI on Medium difficulty or higher.',
    xpBonus: 100,
    coinBonus: 65,
  },
  {
    id: 'winning_streak',
    title: 'Winning Streak',
    description: 'Win 3 consecutive matches.',
    xpBonus: 110,
    coinBonus: 75,
  },
  {
    id: 'expert_champion',
    title: 'Expert Champion',
    description: 'Defeat the Expert AI in battle.',
    xpBonus: 200,
    coinBonus: 150,
  },
];

export function createDefaultProfile(): PlayerProfile {
  return {
    name: 'Challenger',
    avatarId: 'crown',
    xp: 0,
    coins: 100,
    totalMatches: 0,
    wins: 0,
    losses: 0,
    currentStreak: 0,
    bestStreak: 0,
    wallsPlacedTotal: 0,
    unlockedAchievements: [],
    rewardedMatchIds: [],
    dailyCompleted: {},
    tournamentWins: 0,
  };
}

const VALID_ACHIEVEMENT_IDS = new Set<AchievementId>(ACHIEVEMENTS.map((a) => a.id));
const VALID_AVATAR_IDS = new Set<string>(AVATAR_OPTIONS.map((a) => a.id));

function toSafeNonNegInt(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.floor(value));
}

export function sanitizePlayerName(raw: unknown, fallback: string = 'Challenger'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, 18);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function sanitizeProfile(raw: unknown): PlayerProfile {
  const defaults = createDefaultProfile();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;
  const parsed = raw as Partial<PlayerProfile>;

  const totalMatches = toSafeNonNegInt(parsed.totalMatches, defaults.totalMatches);
  const wins = toSafeNonNegInt(parsed.wins, defaults.wins);
  const losses = toSafeNonNegInt(parsed.losses, defaults.losses);
  const currentStreak = toSafeNonNegInt(parsed.currentStreak, defaults.currentStreak);
  const bestStreak = Math.max(
    currentStreak,
    toSafeNonNegInt(parsed.bestStreak, defaults.bestStreak),
  );

  const dailyCompleted: Record<string, string[]> = {};
  if (parsed.dailyCompleted && typeof parsed.dailyCompleted === 'object' && !Array.isArray(parsed.dailyCompleted)) {
    for (const [k, v] of Object.entries(parsed.dailyCompleted)) {
      if (Array.isArray(v)) {
        const ids = v.filter((item): item is string => typeof item === 'string' && item.length > 0);
        if (ids.length > 0) dailyCompleted[k] = Array.from(new Set(ids));
      }
    }
  }

  return {
    name: sanitizePlayerName(parsed.name, defaults.name),
    avatarId:
      typeof parsed.avatarId === 'string' && VALID_AVATAR_IDS.has(parsed.avatarId)
        ? parsed.avatarId
        : defaults.avatarId,
    xp: toSafeNonNegInt(parsed.xp, defaults.xp),
    coins: toSafeNonNegInt(parsed.coins, defaults.coins),
    totalMatches: Math.max(totalMatches, wins + losses),
    wins,
    losses,
    currentStreak,
    bestStreak,
    wallsPlacedTotal: toSafeNonNegInt(parsed.wallsPlacedTotal, defaults.wallsPlacedTotal),
    unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
      ? Array.from(
          new Set(
            parsed.unlockedAchievements.filter(
              (id): id is AchievementId =>
                typeof id === 'string' && VALID_ACHIEVEMENT_IDS.has(id as AchievementId),
            ),
          ),
        )
      : [],
    rewardedMatchIds: Array.isArray(parsed.rewardedMatchIds)
      ? parsed.rewardedMatchIds
          .filter((id): id is string => typeof id === 'string' && id.length > 0)
          .slice(-200)
      : [],
    dailyCompleted,
    tournamentWins: toSafeNonNegInt(parsed.tournamentWins, defaults.tournamentWins),
  };
}

export function loadProfile(): PlayerProfile {
  if (typeof localStorage === 'undefined') return createDefaultProfile();
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return createDefaultProfile();
    return sanitizeProfile(JSON.parse(raw));
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: PlayerProfile): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors safely
  }
}

/**
 * Progressive level calculation: Level 1 = 0 XP, Level 2 = 150 XP, Level 3 = 350 XP, ...
 */
export function getLevelInfo(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progress: number;
} {
  let level = 1;
  let remaining = toSafeNonNegInt(xp, 0);
  let needed = 150;
  while (remaining >= needed) {
    remaining -= needed;
    level++;
    needed = 150 + (level - 1) * 75;
  }
  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp: needed,
    progress: Math.min(1, remaining / needed),
  };
}

export function getWinPercentage(profile: PlayerProfile): number {
  const total = toSafeNonNegInt(profile.totalMatches, 0);
  const wins = toSafeNonNegInt(profile.wins, 0);
  if (total === 0) return 0;
  return Math.min(100, Math.round((wins / total) * 100));
}

export interface MatchOutcomeInput {
  matchId: string;
  mode: GameMode;
  winner: Player;
  wallsPlacedByBlue: number;
  aiDifficulty?: AIDifficulty;
  dailyReward?: { dateKey: string; challengeId: string; xp: number; coins: number };
  tournamentChampionBonus?: boolean;
}

const AI_BONUS_MULT: Record<AIDifficulty, number> = {
  easy: 1.0,
  medium: 1.35,
  hard: 1.75,
  expert: 2.4,
};

/**
 * Awards XP, coins, updates win/loss stats, streaks, daily progress, and achievements.
 * Strictly idempotent per matchId to prevent duplicate rewards across re-renders or reloads.
 */
export function recordMatchOutcome(
  profile: PlayerProfile,
  input: MatchOutcomeInput,
): { profile: PlayerProfile; reward: RewardSummary } {
  if (profile.rewardedMatchIds.includes(input.matchId)) {
    const lv = getLevelInfo(profile.xp);
    return {
      profile,
      reward: {
        matchId: input.matchId,
        xpEarned: 0,
        coinsEarned: 0,
        wonBonusXp: 0,
        wonBonusCoins: 0,
        leveledUp: false,
        newLevel: lv.level,
        newlyUnlockedAchievements: [],
        duplicatePrevented: true,
      },
    };
  }

  const prevLevel = getLevelInfo(profile.xp).level;
  const didWin = input.winner === 'blue';
  const mult =
    input.mode === 'local' || input.mode === 'tournament_local'
      ? 1.0
      : AI_BONUS_MULT[input.aiDifficulty ?? 'medium'];

  const baseXp = Math.round(25 * mult);
  const baseCoins = Math.round(15 * mult);
  let wonBonusXp = didWin ? Math.round(45 * mult) : 0;
  let wonBonusCoins = didWin ? Math.round(30 * mult) : 0;

  // Daily challenge completion bonus (awarded once per date+challenge)
  const nextDaily = { ...profile.dailyCompleted };
  if (didWin && input.dailyReward) {
    const list = nextDaily[input.dailyReward.dateKey]
      ? [...nextDaily[input.dailyReward.dateKey]]
      : [];
    if (!list.includes(input.dailyReward.challengeId)) {
      list.push(input.dailyReward.challengeId);
      nextDaily[input.dailyReward.dateKey] = list;
      wonBonusXp += input.dailyReward.xp;
      wonBonusCoins += input.dailyReward.coins;
    }
  }

  if (input.tournamentChampionBonus && didWin) {
    wonBonusXp += 100;
    wonBonusCoins += 75;
  }

  const totalMatches = profile.totalMatches + 1;
  const wins = profile.wins + (didWin ? 1 : 0);
  const losses = profile.losses + (didWin ? 0 : 1);
  const currentStreak = didWin ? profile.currentStreak + 1 : 0;
  const bestStreak = Math.max(profile.bestStreak, currentStreak);
  const wallsPlacedTotal = profile.wallsPlacedTotal + Math.max(0, input.wallsPlacedByBlue);
  const tournamentWins =
    profile.tournamentWins + (input.tournamentChampionBonus && didWin ? 1 : 0);

  // Evaluate achievement unlocks
  const unlocked = new Set<AchievementId>(profile.unlockedAchievements);
  const newlyUnlocked: AchievementId[] = [];
  let achXp = 0;
  let achCoins = 0;

  const tryUnlock = (id: AchievementId, condition: boolean) => {
    if (condition && !unlocked.has(id)) {
      unlocked.add(id);
      newlyUnlocked.push(id);
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) {
        achXp += def.xpBonus;
        achCoins += def.coinBonus;
      }
    }
  };

  tryUnlock('first_victory', wins >= 1);
  tryUnlock('maze_master', wins >= 5);
  tryUnlock(
    'wall_strategist',
    wallsPlacedTotal >= 20 || (didWin && input.wallsPlacedByBlue >= 6),
  );
  tryUnlock(
    'ai_challenger',
    didWin &&
      (input.mode === 'ai' || input.mode === 'daily' || input.mode === 'tournament_ai') &&
      input.aiDifficulty !== undefined &&
      input.aiDifficulty !== 'easy',
  );
  tryUnlock('winning_streak', bestStreak >= 3);
  tryUnlock(
    'expert_champion',
    didWin &&
      (input.mode === 'ai' || input.mode === 'daily' || input.mode === 'tournament_ai') &&
      input.aiDifficulty === 'expert',
  );

  const xpEarned = baseXp + wonBonusXp + achXp;
  const coinsEarned = baseCoins + wonBonusCoins + achCoins;
  const nextXp = profile.xp + xpEarned;
  const newLevel = getLevelInfo(nextXp).level;

  const nextProfile: PlayerProfile = {
    ...profile,
    xp: nextXp,
    coins: profile.coins + coinsEarned,
    totalMatches,
    wins,
    losses,
    currentStreak,
    bestStreak,
    wallsPlacedTotal,
    unlockedAchievements: Array.from(unlocked),
    rewardedMatchIds: [...profile.rewardedMatchIds.slice(-199), input.matchId],
    dailyCompleted: nextDaily,
    tournamentWins,
  };

  return {
    profile: nextProfile,
    reward: {
      matchId: input.matchId,
      xpEarned,
      coinsEarned,
      wonBonusXp,
      wonBonusCoins,
      leveledUp: newLevel > prevLevel,
      newLevel,
      newlyUnlockedAchievements: newlyUnlocked,
      duplicatePrevented: false,
    },
  };
}
