import React from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Cpu,
  Flame,
  History,
  Lock,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  BOARD_SIZE,
  type AIDifficulty,
  type DailyChallenge,
  type GameState,
  type InitialBoardSetup,
  type MatchReplay,
  type PlayerProfile,
  type RewardSummary,
  type TournamentState,
} from '../game/types';
import {
  ACHIEVEMENTS,
  AVATAR_OPTIONS,
  getLevelInfo,
  getWinPercentage,
  sanitizePlayerName,
} from '../game/progression';
import { getTournamentRoundDifficulty } from '../game/tournament';
import { AvatarBadge } from './AvatarBadge';
import { CameraControls } from './CameraControls';

const SURFACE_STYLE: React.CSSProperties = {
  backgroundColor: 'rgba(20, 16, 13, 0.94)',
};

const DIFF_LABELS: Record<AIDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  expert: 'Expert',
};

/* ------------------------------------------------------------------ */
/* Mini SVG Board Preview for Daily Challenges                        */
/* ------------------------------------------------------------------ */
const MiniBoardPreview: React.FC<{ setup: InitialBoardSetup }> = ({ setup }) => {
  const cell = 10;
  const pad = 4;
  const size = BOARD_SIZE * cell + pad * 2;
  return (
    <svg
      width={72}
      height={72}
      viewBox={`0 0 ${size} ${size}`}
      className="shrink-0 rounded-lg border border-[#d4a652]/30 bg-[#1f1914]"
      aria-hidden="true"
    >
      {/* Grid cells */}
      {Array.from({ length: BOARD_SIZE }).map((_, r) =>
        Array.from({ length: BOARD_SIZE }).map((__, c) => (
          <rect
            key={`${r}-${c}`}
            x={pad + c * cell + 0.5}
            y={pad + r * cell + 0.5}
            width={cell - 1}
            height={cell - 1}
            rx={1}
            fill={(r + c) % 2 === 0 ? '#2f261f' : '#28201a'}
          />
        )),
      )}
      {/* Pre-placed walls */}
      {setup.walls.map((w, i) => {
        const color = w.owner === 'blue' ? '#60a5fa' : '#f87171';
        if (w.orientation === 'H') {
          return (
            <rect
              key={i}
              x={pad + w.col * cell}
              y={pad + (w.row + 1) * cell - 1.3}
              width={cell * 2}
              height={2.6}
              rx={1}
              fill={color}
            />
          );
        }
        return (
          <rect
            key={i}
            x={pad + (w.col + 1) * cell - 1.3}
            y={pad + w.row * cell}
            width={2.6}
            height={cell * 2}
            rx={1}
            fill={color}
          />
        );
      })}
      {/* Blue pawn */}
      <circle
        cx={pad + setup.positions.blue.col * cell + cell / 2}
        cy={pad + setup.positions.blue.row * cell + cell / 2}
        r={3.2}
        fill="#2563eb"
        stroke="#bfdbfe"
        strokeWidth={1}
      />
      {/* Red pawn */}
      <circle
        cx={pad + setup.positions.red.col * cell + cell / 2}
        cy={pad + setup.positions.red.row * cell + cell / 2}
        r={3.2}
        fill="#dc2626"
        stroke="#fecaca"
        strokeWidth={1}
      />
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/* Player Profile Screen                                              */
/* ------------------------------------------------------------------ */
export const ProfileScreen: React.FC<{
  profile: PlayerProfile;
  onUpdateProfile: (patch: Partial<Pick<PlayerProfile, 'name' | 'avatarId'>>) => void;
  onBack: () => void;
}> = ({ profile, onUpdateProfile, onBack }) => {
  const [nameDraft, setNameDraft] = React.useState(profile.name);
  const [nameError, setNameError] = React.useState<string | null>(null);
  const levelInfo = getLevelInfo(profile.xp);
  const winPct = getWinPercentage(profile);

  React.useEffect(() => {
    setNameDraft(profile.name);
  }, [profile.name]);

  const commitName = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      setNameError('Name cannot be empty.');
      const fallback = sanitizePlayerName(profile.name, 'Challenger');
      setNameDraft(fallback);
      onUpdateProfile({ name: fallback });
      return;
    }
    setNameError(null);
    const clean = sanitizePlayerName(trimmed, 'Challenger');
    setNameDraft(clean);
    if (clean !== profile.name) {
      onUpdateProfile({ name: clean });
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-overlay-sm bg-black/65">
      <div
        className="animate-modal-in w-full max-w-lg max-h-[min(90vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/30 p-5 sm:p-6 shadow-2xl"
        style={SURFACE_STYLE}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4 shrink-0">
          <h2 className="font-display text-2xl font-bold text-[#f8f1e5]">Player Profile</h2>
          <button
            type="button"
            onClick={() => {
              commitName(nameDraft);
              onBack();
            }}
            aria-label="Back to menu"
            className="w-11 h-11 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="panel-scroll overflow-y-auto pr-1 flex flex-col gap-5">
          {/* Identity + Level Card */}
          <div className="rounded-xl border border-white/10 bg-black/25 p-4 flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <AvatarBadge avatarId={profile.avatarId} size={56} />
              <div className="flex-1 min-w-0">
                <label htmlFor="player-name-input" className="block text-[11px] font-semibold text-[#c7baa9] mb-1">
                  Player Name
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  maxLength={18}
                  value={nameDraft}
                  onChange={(e) => {
                    const next = e.target.value;
                    setNameDraft(next);
                    if (next.trim().length > 0) {
                      setNameError(null);
                      onUpdateProfile({ name: next.trim().slice(0, 18) });
                    } else {
                      setNameError('Name cannot be empty.');
                    }
                  }}
                  onBlur={() => commitName(nameDraft)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      commitName(nameDraft);
                      (e.target as HTMLInputElement).blur();
                    }
                  }}
                  placeholder="Enter your name"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-[#d4a652]/35 bg-[#16120f] text-[#f8f1e5] font-display font-bold text-base focus:outline-none focus:border-[#d4a652]"
                />
                {nameError && (
                  <p className="text-[11px] text-[#f87171] mt-1">{nameError}</p>
                )}
              </div>
            </div>

            {/* Level & Coins */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-display font-bold text-[#d4a652]">
                    Level {levelInfo.level}
                  </span>
                  <span className="font-mono-num text-[#c7baa9]">
                    {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#d4a652] transition-all duration-300"
                    style={{ width: `${Math.round(levelInfo.progress * 100)}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#d4a652]/30 bg-[#d4a652]/12 shrink-0">
                <Coins className="w-4 h-4 text-[#d4a652]" />
                <span className="font-mono-num font-bold text-sm text-[#f8f1e5]">
                  {profile.coins}
                </span>
              </div>
            </div>
          </div>

          {/* Avatar Picker */}
          <div>
            <div className="text-xs font-semibold text-[#c7baa9] mb-2">Choose Avatar</div>
            <div className="grid grid-cols-4 gap-2">
              {AVATAR_OPTIONS.map((av) => {
                const active = profile.avatarId === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateProfile({ avatarId: av.id })}
                    className={`min-h-[68px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                      active
                        ? 'border-[#d4a652] bg-[#d4a652]/18'
                        : 'border-white/10 hover:bg-white/5'
                    }`}
                  >
                    <AvatarBadge avatarId={av.id} size={32} />
                    <span className="text-[11px] font-medium text-[#e5dccf] truncate max-w-full">
                      {av.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Career Stats */}
          <div>
            <div className="text-xs font-semibold text-[#c7baa9] mb-2">Career Stats</div>
            <div className="grid grid-cols-3 gap-2 font-mono-num">
              <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-center">
                <div className="text-xl font-bold text-[#f8f1e5]">{profile.totalMatches}</div>
                <div className="text-[11px] text-[#a99b88] font-sans">Matches</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-center">
                <div className="text-xl font-bold text-[#60a5fa]">{profile.wins}</div>
                <div className="text-[11px] text-[#a99b88] font-sans">Wins</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-center">
                <div className="text-xl font-bold text-[#f87171]">{profile.losses}</div>
                <div className="text-[11px] text-[#a99b88] font-sans">Losses</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-center">
                <div className="text-xl font-bold text-[#f8f1e5]">{winPct}%</div>
                <div className="text-[11px] text-[#a99b88] font-sans">Win Rate</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-center">
                <div className="text-xl font-bold text-[#d4a652] flex items-center justify-center gap-1">
                  <Flame className="w-4 h-4" />
                  {profile.bestStreak}
                </div>
                <div className="text-[11px] text-[#a99b88] font-sans">Best Streak</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-center">
                <div className="text-xl font-bold text-[#34d399]">{profile.tournamentWins}</div>
                <div className="text-[11px] text-[#a99b88] font-sans">Trophies</div>
              </div>
            </div>
          </div>

          {/* Achievements */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#c7baa9]">Achievements</span>
              <span className="text-xs font-mono-num text-[#d4a652]">
                {profile.unlockedAchievements.length} / {ACHIEVEMENTS.length}
              </span>
            </div>
            <div className="flex flex-col gap-2 pb-1">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = profile.unlockedAchievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl border p-3 flex items-center gap-3 ${
                      unlocked
                        ? 'border-[#d4a652]/45 bg-[#d4a652]/12'
                        : 'border-white/10 bg-black/20 opacity-70'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                        unlocked
                          ? 'bg-[#d4a652] text-[#17120e]'
                          : 'bg-white/10 text-[#9b8e7c]'
                      }`}
                    >
                      {unlocked ? <Award className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-[#f8f1e5] truncate">
                          {ach.title}
                        </span>
                        {unlocked && (
                          <span className="text-[10px] font-semibold text-[#34d399] shrink-0">
                            Unlocked
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#c7baa9] leading-snug">{ach.description}</p>
                    </div>
                    <div className="text-right font-mono-num text-[11px] shrink-0">
                      <div className="text-[#d4a652]">+{ach.xpBonus} XP</div>
                      <div className="text-[#e5dccf]">+{ach.coinBonus}c</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="mt-4 w-full min-h-[48px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm cursor-pointer shrink-0"
        >
          Save & Close
        </button>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Daily Challenges Screen                                            */
/* ------------------------------------------------------------------ */
export const DailyChallengesScreen: React.FC<{
  challenges: DailyChallenge[];
  completedIds: string[];
  onStartChallenge: (challenge: DailyChallenge) => void;
  onBack: () => void;
}> = ({ challenges, completedIds, onStartChallenge, onBack }) => {
  const dateKey = challenges[0]?.dateKey ?? '';
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-overlay-sm bg-black/65">
      <div
        className="animate-modal-in w-full max-w-lg max-h-[min(90vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/30 p-5 sm:p-6 shadow-2xl"
        style={SURFACE_STYLE}
      >
        <div className="flex items-center justify-between mb-1 shrink-0">
          <h2 className="font-display text-2xl font-bold text-[#f8f1e5]">Daily Challenges</h2>
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to menu"
            className="w-11 h-11 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-[#c7baa9] mb-4 shrink-0 font-mono-num">
          {dateKey} · {completedIds.length} / {challenges.length} completed today
        </p>

        <div className="panel-scroll overflow-y-auto pr-1 flex flex-col gap-3">
          {challenges.map((ch) => {
            const done = completedIds.includes(ch.id);
            const diffColor =
              ch.difficulty === 'easy'
                ? 'text-[#34d399]'
                : ch.difficulty === 'medium'
                  ? 'text-[#fbbf24]'
                  : 'text-[#f87171]';
            return (
              <div
                key={ch.id}
                className={`rounded-xl border p-3.5 flex flex-col gap-3 ${
                  done
                    ? 'border-[#34d399]/40 bg-[#065f46]/15'
                    : 'border-white/12 bg-black/25'
                }`}
              >
                <div className="flex items-start gap-3">
                  <MiniBoardPreview setup={ch.setup} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-base text-[#f8f1e5] truncate">
                        {ch.title}
                      </span>
                      <span className={`text-[11px] font-bold uppercase shrink-0 ${diffColor}`}>
                        {DIFF_LABELS[ch.difficulty]}
                      </span>
                    </div>
                    <p className="text-xs text-[#c7baa9] mt-0.5 leading-snug">
                      {ch.description}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-xs font-mono-num">
                      <span className="text-[#d4a652]">+{ch.xpReward} XP</span>
                      <span className="text-[#e5dccf]">+{ch.coinReward} Coins</span>
                      <span className="text-[#a99b88]">{ch.setup.wallsLeft.blue}w each</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onStartChallenge(ch)}
                  className={`w-full min-h-[44px] rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                    done
                      ? 'border border-[#34d399]/50 text-[#34d399] hover:bg-[#34d399]/10'
                      : 'bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e]'
                  }`}
                >
                  {done ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Completed · Replay</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>Play Challenge</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Tournament Setup Screen                                            */
/* ------------------------------------------------------------------ */
export const TournamentSetupScreen: React.FC<{
  activeTournament?: TournamentState | null;
  onResumeTournament?: () => void;
  onAbandonTournament?: () => void;
  onStartLocal: (rounds: 3 | 5) => void;
  onStartAI: (rounds: 3 | 4) => void;
  onBack: () => void;
}> = ({
  activeTournament,
  onResumeTournament,
  onAbandonTournament,
  onStartLocal,
  onStartAI,
  onBack,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-overlay bg-black/65">
      <div
        className="animate-modal-in w-full max-w-md max-h-[min(90vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/30 p-5 sm:p-6 shadow-2xl"
        style={SURFACE_STYLE}
      >
        <div className="flex items-center justify-between mb-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-[#d4a652]" />
            <h2 className="font-display text-2xl font-bold text-[#f8f1e5]">Tournament Mode</h2>
          </div>
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to menu"
            className="w-11 h-11 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="panel-scroll overflow-y-auto pr-1 flex flex-col gap-4">
          {/* Saved In-Progress Tournament */}
          {activeTournament && activeTournament.champion === null && onResumeTournament && (
            <div className="rounded-xl border border-[#d4a652]/55 bg-[#d4a652]/14 p-4">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-display font-bold text-sm text-[#f8f1e5]">
                  Resume {activeTournament.type === 'ai' ? 'AI Gauntlet' : 'Local Tournament'}
                </span>
                <span className="text-xs font-mono-num font-bold text-[#d4a652]">
                  {activeTournament.scores.blue}–{activeTournament.scores.red}
                </span>
              </div>
              <p className="text-xs text-[#e5dccf]/85 mb-3">
                Round {activeTournament.currentRound} of {activeTournament.totalRounds} ready to continue.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onResumeTournament}
                  className="flex-1 min-h-[42px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm cursor-pointer transition"
                >
                  Resume Round {activeTournament.currentRound}
                </button>
                {onAbandonTournament && (
                  <button
                    type="button"
                    onClick={onAbandonTournament}
                    className="min-h-[42px] px-3.5 rounded-xl border border-white/15 hover:bg-white/10 text-[#c7baa9] text-xs font-medium cursor-pointer transition"
                  >
                    Discard
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Local Tournament */}
          <div className="rounded-xl border border-[#60a5fa]/35 bg-[#2563eb]/10 p-4">
            <div className="flex items-center gap-2.5 mb-1">
              <Users className="w-5 h-5 text-[#60a5fa]" />
              <h3 className="font-display font-bold text-lg text-[#f8f1e5]">
                Local Tournament
              </h3>
            </div>
            <p className="text-xs text-[#c7baa9] mb-3">
              Head-to-head series on one device. First to clinch the majority wins the trophy.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onStartLocal(3)}
                className="min-h-[46px] rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white font-display font-bold text-sm cursor-pointer transition"
              >
                Best of 3
              </button>
              <button
                type="button"
                onClick={() => onStartLocal(5)}
                className="min-h-[46px] rounded-xl border border-[#60a5fa]/50 hover:bg-[#2563eb]/25 text-[#dbeafe] font-display font-bold text-sm cursor-pointer transition"
              >
                Best of 5
              </button>
            </div>
          </div>

          {/* AI Tournament */}
          <div className="rounded-xl border border-[#f87171]/35 bg-[#dc2626]/10 p-4">
            <div className="flex items-center gap-2.5 mb-1">
              <Cpu className="w-5 h-5 text-[#f87171]" />
              <h3 className="font-display font-bold text-lg text-[#f8f1e5]">
                AI Gauntlet
              </h3>
            </div>
            <p className="text-xs text-[#c7baa9] mb-3">
              Face escalating AI opponents across consecutive rounds. Bonus XP & coins for the champion.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onStartAI(3)}
                className="min-h-[46px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm cursor-pointer transition"
              >
                3 Rounds
              </button>
              <button
                type="button"
                onClick={() => onStartAI(4)}
                className="min-h-[46px] rounded-xl border border-[#d4a652]/60 hover:bg-[#d4a652]/18 text-[#f8f1e5] font-display font-bold text-sm cursor-pointer transition"
              >
                4 Rounds (Pro)
              </button>
            </div>
            <p className="text-[11px] text-[#c7baa9]/80 mt-2">
              3 Rounds: Easy → Medium → Hard · 4 Rounds: adds Expert finale
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Tournament Round / Champion Result Screen                          */
/* ------------------------------------------------------------------ */
export const TournamentResultScreen: React.FC<{
  tournament: TournamentState;
  lastReward: RewardSummary | null;
  onNextRound: () => void;
  onNewTournament: () => void;
  onMainMenu: () => void;
}> = ({ tournament, lastReward, onNextRound, onNewTournament, onMainMenu }) => {
  const isFinished = tournament.champion !== null;
  const championIsBlue = tournament.champion === 'blue';
  const nextDiff = !isFinished ? getTournamentRoundDifficulty(tournament) : undefined;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-overlay bg-black/65">
      <div
        className="animate-modal-in w-full max-w-md max-h-[min(90vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/45 p-6 shadow-2xl text-center"
        style={SURFACE_STYLE}
      >
        <div
          className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-3 shrink-0 ${
            isFinished
              ? championIsBlue
                ? 'bg-[#d4a652]/25 text-[#d4a652]'
                : 'bg-[#dc2626]/25 text-[#f87171]'
              : 'bg-[#2563eb]/20 text-[#60a5fa]'
          }`}
        >
          <Trophy className="w-9 h-9" />
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#f8f1e5]">
          {isFinished
            ? championIsBlue
              ? tournament.type === 'ai'
                ? 'Tournament Champion!'
                : 'Blue Wins Trophy!'
              : tournament.type === 'ai'
                ? 'AI Wins Tournament'
                : 'Red Wins Trophy!'
            : `Round ${tournament.results.length} Complete`}
        </h2>

        {/* Series Scoreboard */}
        <div className="grid grid-cols-3 items-center gap-2 rounded-xl border border-white/10 bg-black/30 py-3 px-4 my-4 font-mono-num">
          <div>
            <div className="text-2xl font-bold text-[#60a5fa]">{tournament.scores.blue}</div>
            <div className="text-[11px] font-sans text-[#c7baa9]">
              {tournament.type === 'ai' ? 'You' : 'Blue'}
            </div>
          </div>
          <div className="text-xs font-sans text-[#9b8e7c]">
            {isFinished ? 'Final Score' : `of ${tournament.totalRounds} Rounds`}
          </div>
          <div>
            <div className="text-2xl font-bold text-[#f87171]">{tournament.scores.red}</div>
            <div className="text-[11px] font-sans text-[#c7baa9]">
              {tournament.type === 'ai' ? 'AI' : 'Red'}
            </div>
          </div>
        </div>

        {/* Reward callout */}
        {lastReward && !lastReward.duplicatePrevented && lastReward.xpEarned > 0 && (
          <div className="rounded-xl border border-[#d4a652]/30 bg-[#d4a652]/10 px-4 py-2.5 mb-3 flex items-center justify-center gap-4 text-xs font-mono-num">
            <span className="text-[#d4a652] font-bold">+{lastReward.xpEarned} XP</span>
            <span className="text-[#f8f1e5] font-bold">+{lastReward.coinsEarned} Coins</span>
            {lastReward.leveledUp && (
              <span className="text-[#34d399] font-sans font-bold">
                Level {lastReward.newLevel}!
              </span>
            )}
          </div>
        )}

        {/* Round History */}
        <div className="panel-scroll overflow-y-auto flex flex-col gap-1.5 mb-4 text-left max-h-[160px]">
          {tournament.results.map((r) => (
            <div
              key={r.roundNumber}
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-black/25 border border-white/8 text-xs"
            >
              <span className="text-[#e5dccf] font-medium truncate">{r.label}</span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono-num text-[#a99b88]">{r.moves} moves</span>
                <span
                  className={`font-bold ${
                    r.winner === 'blue' ? 'text-[#60a5fa]' : 'text-[#f87171]'
                  }`}
                >
                  {r.winner === 'blue' ? 'Blue' : tournament.type === 'ai' ? 'AI' : 'Red'}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 shrink-0">
          {!isFinished ? (
            <button
              type="button"
              onClick={onNextRound}
              className="w-full min-h-[50px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4.5 h-4.5 fill-current" />
              <span>
                Start Round {tournament.currentRound}
                {nextDiff ? ` (${DIFF_LABELS[nextDiff]})` : ''}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onNewTournament}
              className="w-full min-h-[50px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4.5 h-4.5" />
              <span>New Tournament</span>
            </button>
          )}
          <button
            type="button"
            onClick={onMainMenu}
            className="w-full min-h-[46px] rounded-xl border border-white/15 hover:bg-white/10 text-[#f5efe6] font-medium text-sm cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Saved Replays List Screen                                          */
/* ------------------------------------------------------------------ */
export const ReplaysScreen: React.FC<{
  replays: MatchReplay[];
  onPlayReplay: (replay: MatchReplay) => void;
  onDeleteReplay: (id: string) => void;
  onBack: () => void;
}> = ({ replays, onPlayReplay, onDeleteReplay, onBack }) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-overlay-sm bg-black/65">
      <div
        className="animate-modal-in w-full max-w-lg max-h-[min(88vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/30 p-5 sm:p-6 shadow-2xl"
        style={SURFACE_STYLE}
      >
        <div className="flex items-center justify-between mb-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-[#d4a652]" />
            <h2 className="font-display text-2xl font-bold text-[#f8f1e5]">Match Replays</h2>
          </div>
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to menu"
            className="w-11 h-11 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        {replays.length === 0 ? (
          <div className="py-12 text-center text-[#c7baa9] text-sm">
            <History className="w-10 h-10 mx-auto mb-3 text-[#7a6d5d]" />
            <p>No completed matches recorded yet.</p>
            <p className="text-xs text-[#9b8e7c] mt-1">
              Finish any match to review it move by move.
            </p>
          </div>
        ) : (
          <div className="panel-scroll overflow-y-auto pr-1 flex flex-col gap-2.5">
            {replays.map((rp) => {
              const dt = new Date(rp.createdAt);
              const dateStr = dt.toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              });
              const winnerLabel = rp.winner === 'blue' ? 'Blue Won' : rp.aiDifficulty ? 'AI Won' : 'Red Won';
              return (
                <div
                  key={rp.id}
                  className="rounded-xl border border-white/12 bg-black/25 p-3.5 flex items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-display font-bold text-sm sm:text-base text-[#f8f1e5] truncate">
                      {rp.label}
                    </div>
                    <div className="flex items-center gap-2 text-xs mt-0.5 font-mono-num">
                      <span
                        className={`font-semibold font-sans ${
                          rp.winner === 'blue' ? 'text-[#60a5fa]' : 'text-[#f87171]'
                        }`}
                      >
                        {winnerLabel}
                      </span>
                      <span className="text-[#7a6d5d]">·</span>
                      <span className="text-[#c7baa9]">{rp.turnCount} moves</span>
                      <span className="text-[#7a6d5d]">·</span>
                      <span className="text-[#a99b88] font-sans">{dateStr}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPlayReplay(rp)}
                    aria-label={`Play replay ${rp.label}`}
                    className="min-h-[42px] px-3.5 rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Watch</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteReplay(rp.id)}
                    aria-label={`Delete replay ${rp.label}`}
                    className="min-h-[42px] min-w-[42px] rounded-xl border border-white/12 hover:bg-[#dc2626]/20 text-[#c7baa9] hover:text-[#fca5a5] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Active Replay Playback HUD                                         */
/* ------------------------------------------------------------------ */
export const ReplayHud: React.FC<{
  replay: MatchReplay;
  step: number;
  state: GameState;
  playing: boolean;
  speed: 1 | 2;
  onTogglePlay: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
  onRestart: () => void;
  onToggleSpeed: () => void;
  onExit: () => void;
  cameraLocked?: boolean;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onToggleCameraLock?: () => void;
  onResetCamera?: () => void;
}> = ({
  replay,
  step,
  state,
  playing,
  speed,
  onTogglePlay,
  onStepBack,
  onStepForward,
  onRestart,
  onToggleSpeed,
  onExit,
  cameraLocked = false,
  onZoomIn,
  onZoomOut,
  onToggleCameraLock,
  onResetCamera,
}) => {
  const showCameraControls = Boolean(onZoomIn && onZoomOut && onToggleCameraLock && onResetCamera);
  const total = replay.moves.length;
  const pct = total === 0 ? 0 : Math.round((step / total) * 100);
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
      {/* Top Bar */}
      <div className="safe-replay-top w-full flex flex-col gap-2">
        <div className="w-full flex items-start justify-between gap-2">
          <div
            className="pointer-events-auto rounded-xl border border-[#d4a652]/30 px-3.5 py-2 shadow-lg"
            style={SURFACE_STYLE}
          >
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#d4a652]">
                Replay
              </span>
              <span className="text-[#7a6d5d]">·</span>
              <span className="font-display font-bold text-sm text-[#f8f1e5]">{replay.label}</span>
            </div>
            <div className="text-xs font-mono-num text-[#c7baa9] mt-0.5">
              Move {step} / {total}
              {step === total && state.winner
                ? ` · ${
                    state.winner === 'blue'
                      ? 'Blue'
                      : replay.mode === 'ai' || replay.mode === 'daily' || replay.mode === 'tournament_ai'
                        ? 'AI'
                        : 'Red'
                  } Wins`
                : ` · ${state.turn === 'blue' ? 'Blue' : 'Red'} to move`}
            </div>
          </div>

          <button
            type="button"
            onClick={onExit}
            aria-label="Exit replay"
            className="pointer-events-auto min-h-[44px] px-3.5 rounded-xl border border-[#d4a652]/30 text-[#f5efe6] hover:bg-[#2a211b] flex items-center gap-1.5 text-sm font-semibold cursor-pointer shadow-lg"
            style={SURFACE_STYLE}
          >
            <X className="w-4 h-4" />
            <span>Exit</span>
          </button>
        </div>

        {/* Mobile Portrait Camera Controls (positioned cleanly above board) */}
        {showCameraControls && (
          <div className="flex md:hidden [@media(max-height:500px)]:hidden justify-end">
            <CameraControls
              orientation="horizontal"
              cameraLocked={cameraLocked}
              onZoomIn={onZoomIn!}
              onZoomOut={onZoomOut!}
              onToggleLock={onToggleCameraLock!}
              onResetCamera={onResetCamera!}
            />
          </div>
        )}
      </div>

      {/* Desktop & Landscape Camera Controls Rail */}
      {showCameraControls && (
        <div className="hidden md:flex [@media(max-height:500px)]:flex fixed safe-edge-right top-1/2 -translate-y-1/2 z-20 pointer-events-none">
          <CameraControls
            orientation="vertical"
            cameraLocked={cameraLocked}
            onZoomIn={onZoomIn!}
            onZoomOut={onZoomOut!}
            onToggleLock={onToggleCameraLock!}
            onResetCamera={onResetCamera!}
          />
        </div>
      )}

      {/* Bottom Playback Controls */}
      <div className="safe-replay-bottom w-full flex flex-col items-center gap-2">
        <div
          className="pointer-events-auto w-full max-w-sm rounded-2xl border border-[#d4a652]/30 p-3 shadow-2xl"
          style={SURFACE_STYLE}
        >
          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden mb-3">
            <div
              className="h-full rounded-full bg-[#d4a652] transition-all duration-150"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={onRestart}
              aria-label="Restart replay"
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#d9cfc0] hover:bg-white/10 cursor-pointer"
            >
              <SkipBack className="w-4.5 h-4.5" />
            </button>
            <button
              type="button"
              disabled={step <= 0}
              onClick={onStepBack}
              aria-label="Previous move"
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#d9cfc0] hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={playing ? 'Pause replay' : 'Play replay'}
              className="min-h-[46px] px-5 rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {playing ? (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>{step >= total ? 'Replay' : 'Play'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={step >= total}
              onClick={onStepForward}
              aria-label="Next move"
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#d9cfc0] hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onToggleSpeed}
              aria-label="Toggle playback speed"
              className="min-h-[44px] min-w-[44px] rounded-xl border border-white/15 hover:bg-white/10 text-[#d4a652] font-mono-num font-bold text-xs cursor-pointer"
            >
              {speed}×
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
