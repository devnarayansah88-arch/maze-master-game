import React from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  Check,
  Coins,
  Copy,
  Cpu,
  FileText,
  History,
  Home,
  Mail,
  Play,
  RotateCcw,
  Settings as SettingsIcon,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import {
  type AIDifficulty,
  type BoardTheme,
  type CameraPreset,
  type GameMode,
  type GameSettings,
  type GameState,
  type PlayerProfile,
  type RewardSummary,
} from '../game/types';
import { ACHIEVEMENTS, getLevelInfo } from '../game/progression';
import { FEEDBACK_EMAIL, buildFeedbackMailto } from '../game/feedback';
import {
  PRIVACY_POLICY_LAST_UPDATED,
  PRIVACY_POLICY_SECTIONS,
  TERMS_OF_SERVICE_LAST_UPDATED,
  TERMS_OF_SERVICE_SECTIONS,
  type LegalSection,
} from '../game/legal';
import { adMobService } from '../ads/admobService';
import { AvatarBadge } from './AvatarBadge';
import { MazeMasterLogo } from './MazeMasterLogo';

const SURFACE_STYLE: React.CSSProperties = {
  backgroundColor: 'rgba(20, 16, 13, 0.94)',
};

const DIFFICULTY_OPTIONS: Array<{
  id: AIDifficulty;
  name: string;
  desc: string;
}> = [
  { id: 'easy', name: 'Easy', desc: 'Simple legal moves and occasional light walls.' },
  { id: 'medium', name: 'Medium', desc: 'Follows shortest paths and blocks strategically.' },
  { id: 'hard', name: 'Hard', desc: 'Looks ahead to protect its route and trap yours.' },
  { id: 'expert', name: 'Expert', desc: 'Deep alpha-beta search balancing path, tempo, and walls.' },
];

const THEME_OPTIONS: Array<{
  id: BoardTheme;
  label: string;
  swatch: string;
  border: string;
}> = [
  { id: 'walnut', label: 'Classic Walnut', swatch: '#6d4a2f', border: '#d4a652' },
  { id: 'obsidian', label: 'Obsidian Futurist', swatch: '#1e293b', border: '#38bdf8' },
  { id: 'jungle', label: 'Jungle Maze', swatch: '#1e4620', border: '#4ade80' },
  { id: 'ice', label: 'Ice Kingdom', swatch: '#38bdf8', border: '#bae6fd' },
  { id: 'lava', label: 'Lava Fortress', swatch: '#7f1d1d', border: '#fb923c' },
  { id: 'galaxy', label: 'Space Galaxy', swatch: '#312e81', border: '#c084fc' },
];

export const MainMenu: React.FC<{
  profile?: PlayerProfile;
  onLocalPlay: () => void;
  onVsAI: () => void;
  onDailyChallenges?: () => void;
  onTournament?: () => void;
  onReplays?: () => void;
  onProfile?: () => void;
  onHowToPlay: () => void;
  onSettings: () => void;
}> = ({
  profile,
  onLocalPlay,
  onVsAI,
  onDailyChallenges,
  onTournament,
  onReplays,
  onProfile,
  onHowToPlay,
  onSettings,
}) => {
  const levelInfo = profile ? getLevelInfo(profile.xp) : null;

  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-between safe-main-menu overflow-y-auto panel-scroll pointer-events-none">
      {/* Subtle vertical vignette scrim so logo & buttons stay crisp without obscuring the center board */}
      <div
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(16,12,10,0.82) 0%, rgba(16,12,10,0.08) 28%, rgba(16,12,10,0.08) 54%, rgba(16,12,10,0.88) 100%)',
        }}
      />

      {/* Top Row: Compact Profile Chip + Logo */}
      <div className="relative w-full flex flex-col items-center gap-2 sm:gap-1 [@media(max-height:500px)]:gap-0 shrink-0">
        {profile && onProfile && levelInfo && (
          <div className="w-full flex justify-end pointer-events-auto [@media(max-height:500px)]:absolute [@media(max-height:500px)]:top-0 [@media(max-height:500px)]:right-0 [@media(max-height:500px)]:w-auto">
            <button
              type="button"
              onClick={onProfile}
              aria-label="Open player profile"
              className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-[#d4a652]/35 hover:border-[#d4a652] hover:bg-[#2a211b] transition cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
              style={SURFACE_STYLE}
            >
              <AvatarBadge avatarId={profile.avatarId} size={30} />
              <div className="text-left leading-tight">
                <div className="text-xs font-display font-bold text-[#f8f1e5] max-w-[96px] truncate">
                  {profile.name || 'Challenger'}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-mono-num text-[#d4a652]">
                  <span>Lv.{levelInfo.level}</span>
                  <span className="text-[#7a6d5d]">·</span>
                  <span className="flex items-center gap-0.5 text-[#e5dccf]">
                    <Coins className="w-2.5 h-2.5 text-[#d4a652]" />
                    {profile.coins}
                  </span>
                </div>
              </div>
            </button>
          </div>
        )}
        <div className="mt-0 sm:-mt-2 [@media(max-height:500px)]:mt-0">
          <MazeMasterLogo />
        </div>
      </div>

      {/* Bottom Action Cluster */}
      <div className="w-full max-w-[360px] sm:max-w-[460px] [@media(max-height:500px)]:max-w-[520px] flex flex-col gap-2 sm:gap-2.5 [@media(max-height:500px)]:gap-1.5 pointer-events-auto mb-0.5 [@media(max-height:500px)]:mb-0 shrink-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 [@media(max-height:500px)]:gap-2">
          <button
            type="button"
            data-start="true"
            onClick={onLocalPlay}
            className="w-full min-h-[48px] [@media(max-height:500px)]:min-h-[40px] px-4 rounded-xl bg-[#d4a652] hover:bg-[#e1b664] active:scale-[0.98] text-[#17120e] font-display font-bold text-sm sm:text-[15px] [@media(max-height:500px)]:text-sm flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(0,0,0,0.5)] transition cursor-pointer whitespace-nowrap"
          >
            <Users className="w-4.5 h-4.5 shrink-0" />
            <span>Play Local 2 Player</span>
          </button>

          <button
            type="button"
            onClick={onVsAI}
            className="w-full min-h-[48px] [@media(max-height:500px)]:min-h-[40px] px-4 rounded-xl border border-[#d4a652]/45 hover:bg-[#2a211b] active:scale-[0.98] text-[#f5efe6] font-display font-semibold text-sm sm:text-[15px] [@media(max-height:500px)]:text-sm flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition cursor-pointer whitespace-nowrap"
            style={SURFACE_STYLE}
          >
            <Cpu className="w-4.5 h-4.5 text-[#d4a652] shrink-0" />
            <span>Play vs AI</span>
          </button>
        </div>

        {/* v2.0 Mode Row */}
        {(onDailyChallenges || onTournament) && (
          <div className="grid grid-cols-2 gap-2.5 [@media(max-height:500px)]:gap-2">
            {onDailyChallenges && (
              <button
                type="button"
                onClick={onDailyChallenges}
                className="min-h-[44px] [@media(max-height:500px)]:min-h-[38px] px-3 rounded-xl border border-white/15 hover:bg-[#2a211b] text-[#f5efe6] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                style={SURFACE_STYLE}
              >
                <Calendar className="w-4 h-4 text-[#34d399] shrink-0" />
                <span className="truncate">Daily</span>
              </button>
            )}
            {onTournament && (
              <button
                type="button"
                onClick={onTournament}
                className="min-h-[44px] [@media(max-height:500px)]:min-h-[38px] px-3 rounded-xl border border-white/15 hover:bg-[#2a211b] text-[#f5efe6] text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                style={SURFACE_STYLE}
              >
                <Trophy className="w-4 h-4 text-[#d4a652] shrink-0" />
                <span className="truncate">Tournament</span>
              </button>
            )}
          </div>
        )}

        {/* Utility Row */}
        <div className="grid grid-cols-3 gap-2">
          {onReplays && (
            <button
              type="button"
              onClick={onReplays}
              className="min-h-[44px] [@media(max-height:500px)]:min-h-[38px] px-2 rounded-xl border border-white/15 hover:bg-[#2a211b] text-[#e5dccf] text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
              style={SURFACE_STYLE}
            >
              <History className="w-3.5 h-3.5 text-[#d4a652] shrink-0" />
              <span>Replays</span>
            </button>
          )}

          <button
            type="button"
            onClick={onHowToPlay}
            className={`min-h-[44px] [@media(max-height:500px)]:min-h-[38px] px-2 rounded-xl border border-white/15 hover:bg-[#2a211b] text-[#e5dccf] text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer ${
              onReplays ? '' : 'col-span-1'
            }`}
            style={SURFACE_STYLE}
          >
            <BookOpen className="w-3.5 h-3.5 text-[#d4a652] shrink-0" />
            <span>Rules</span>
          </button>

          <button
            type="button"
            onClick={onSettings}
            className="min-h-[44px] [@media(max-height:500px)]:min-h-[38px] px-2 rounded-xl border border-white/15 hover:bg-[#2a211b] text-[#e5dccf] text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
            style={SURFACE_STYLE}
          >
            <SettingsIcon className="w-3.5 h-3.5 text-[#d4a652] shrink-0" />
            <span>Settings</span>
          </button>
        </div>

        <p className="text-center text-[11px] [@media(max-height:500px)]:text-[10px] text-[#c7baa9]/80 mt-0.5 [@media(max-height:500px)]:mt-0">
          Race across the 9×9 maze · 10 walls per player
        </p>
      </div>
    </div>
  );
};

export const ModeSelectionScreen: React.FC<{
  onSelectLocal: () => void;
  onSelectAI: () => void;
  onBack: () => void;
}> = ({ onSelectLocal, onSelectAI, onBack }) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-overlay bg-black/55">
      <div
        className="animate-modal-in w-full max-w-md max-h-full overflow-y-auto panel-scroll rounded-2xl border border-[#d4a652]/30 p-6 shadow-2xl"
        style={SURFACE_STYLE}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl font-bold text-[#f8f1e5]">Choose Mode</h2>
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to main menu"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={onSelectLocal}
            className="w-full text-left p-4 rounded-xl border border-[#60a5fa]/35 bg-[#2563eb]/10 hover:bg-[#2563eb]/20 transition cursor-pointer"
          >
            <div className="flex items-center gap-3 mb-1">
              <Users className="w-5 h-5 text-[#60a5fa]" />
              <span className="font-display font-bold text-lg text-[#f8f1e5]">
                Local 2 Player
              </span>
            </div>
            <p className="text-sm text-[#c7baa9]">
              Pass-and-play battle on one device. Blue moves first, Red follows.
            </p>
          </button>

          <button
            type="button"
            onClick={onSelectAI}
            className="w-full text-left p-4 rounded-xl border border-[#f87171]/35 bg-[#dc2626]/10 hover:bg-[#dc2626]/20 transition cursor-pointer"
          >
            <div className="flex items-center gap-3 mb-1">
              <Cpu className="w-5 h-5 text-[#f87171]" />
              <span className="font-display font-bold text-lg text-[#f8f1e5]">
                Single Player vs AI
              </span>
            </div>
            <p className="text-sm text-[#c7baa9]">
              Control Blue against the computer across 4 strategic skill levels.
            </p>
          </button>
        </div>
      </div>
    </div>
  );
};

export const AIDifficultyScreen: React.FC<{
  selected: AIDifficulty;
  onSelect: (d: AIDifficulty) => void;
  onStart: () => void;
  onBack: () => void;
}> = ({ selected, onSelect, onStart, onBack }) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-overlay bg-black/55">
      <div
        className="animate-modal-in w-full max-w-md max-h-full overflow-y-auto panel-scroll rounded-2xl border border-[#d4a652]/30 p-6 shadow-2xl"
        style={SURFACE_STYLE}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-bold text-[#f8f1e5]">Select Difficulty</h2>
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[#c7baa9] mb-4">
          You play as Blue (bottom). AI controls Red (top).
        </p>

        <div className="flex flex-col gap-2.5 mb-5">
          {DIFFICULTY_OPTIONS.map((opt) => {
            const active = selected === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(opt.id)}
                className={`w-full text-left px-4 py-3.5 rounded-xl border transition cursor-pointer ${
                  active
                    ? 'border-[#d4a652] bg-[#d4a652]/18'
                    : 'border-white/12 hover:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-base text-[#f8f1e5]">
                    {opt.name}
                  </span>
                  {active && (
                    <span className="text-xs font-semibold text-[#d4a652]">Selected</span>
                  )}
                </div>
                <p className="text-xs text-[#c7baa9] mt-0.5">{opt.desc}</p>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="w-full min-h-[50px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] active:scale-[0.98] text-[#17120e] font-display font-bold text-base flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Play className="w-4.5 h-4.5 fill-current" />
          <span>Start Match</span>
        </button>
      </div>
    </div>
  );
};

export const HowToPlayScreen: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-overlay bg-black/60">
      <div
        className="animate-modal-in w-full max-w-lg max-h-[min(88vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/30 p-6 shadow-2xl"
        style={SURFACE_STYLE}
      >
        <div className="flex items-center justify-between mb-4 shrink-0">
          <h2 className="font-display text-2xl font-bold text-[#f8f1e5]">How to Play</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close instructions"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="panel-scroll overflow-y-auto pr-1 flex flex-col gap-5 text-sm text-[#e5dccf]">
          <p className="text-[#c7baa9] leading-relaxed">
            Reach the opposite side of the 9×9 board before your opponent. Blue races to the
            top row; Red races to the bottom row. On each turn, either move your pawn OR place
            one wall.
          </p>

          {/* Visual Rule 1: Move */}
          <div className="flex items-center gap-4 border-t border-white/10 pt-4">
            <svg width="72" height="72" viewBox="0 0 72 72" className="shrink-0" aria-hidden="true">
              <rect x="2" y="2" width="68" height="68" rx="8" fill="#231c17" stroke="#d4a652" strokeOpacity="0.35" />
              <line x1="25" y1="2" x2="25" y2="70" stroke="#473a2f" />
              <line x1="47" y1="2" x2="47" y2="70" stroke="#473a2f" />
              <line x1="2" y1="25" x2="70" y2="25" stroke="#473a2f" />
              <line x1="2" y1="47" x2="70" y2="47" stroke="#473a2f" />
              <circle cx="36" cy="36" r="8" fill="#2563eb" stroke="#93c5fd" strokeWidth="1.5" />
              <circle cx="36" cy="14" r="5" fill="#60a5fa" fillOpacity="0.5" />
              <circle cx="36" cy="58" r="5" fill="#60a5fa" fillOpacity="0.5" />
              <circle cx="14" cy="36" r="5" fill="#60a5fa" fillOpacity="0.5" />
              <circle cx="58" cy="36" r="5" fill="#60a5fa" fillOpacity="0.5" />
            </svg>
            <div>
              <h3 className="font-display font-bold text-base text-[#f8f1e5] mb-1">
                1. Move One Square
              </h3>
              <p className="text-xs text-[#c7baa9] leading-relaxed">
                Tap any glowing square to move up, down, left, or right. Pawns cannot move
                through walls.
              </p>
            </div>
          </div>

          {/* Visual Rule 2: Jump & Diagonal */}
          <div className="flex items-center gap-4 border-t border-white/10 pt-4">
            <svg width="72" height="72" viewBox="0 0 72 72" className="shrink-0" aria-hidden="true">
              <rect x="2" y="2" width="68" height="68" rx="8" fill="#231c17" stroke="#d4a652" strokeOpacity="0.35" />
              <line x1="25" y1="2" x2="25" y2="70" stroke="#473a2f" />
              <line x1="47" y1="2" x2="47" y2="70" stroke="#473a2f" />
              <line x1="2" y1="25" x2="70" y2="25" stroke="#473a2f" />
              <line x1="2" y1="47" x2="70" y2="47" stroke="#473a2f" />
              <line x1="22" y1="24" x2="50" y2="24" stroke="#d4a652" strokeWidth="4" strokeLinecap="round" />
              <circle cx="36" cy="58" r="7.5" fill="#2563eb" stroke="#93c5fd" strokeWidth="1.5" />
              <circle cx="36" cy="36" r="7.5" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.5" />
              <circle cx="14" cy="36" r="5" fill="#f59e0b" />
              <circle cx="58" cy="36" r="5" fill="#f59e0b" />
            </svg>
            <div>
              <h3 className="font-display font-bold text-base text-[#f8f1e5] mb-1">
                2. Jump & Diagonal Sidestep
              </h3>
              <p className="text-xs text-[#c7baa9] leading-relaxed">
                Face-to-face pawns jump straight over each other. If a wall or edge blocks the
                landing square, amber diagonal sidesteps unlock.
              </p>
            </div>
          </div>

          {/* Visual Rule 3: Walls */}
          <div className="flex items-center gap-4 border-t border-white/10 pt-4">
            <svg width="72" height="72" viewBox="0 0 72 72" className="shrink-0" aria-hidden="true">
              <rect x="2" y="2" width="68" height="68" rx="8" fill="#231c17" stroke="#d4a652" strokeOpacity="0.35" />
              <line x1="25" y1="2" x2="25" y2="70" stroke="#473a2f" />
              <line x1="47" y1="2" x2="47" y2="70" stroke="#473a2f" />
              <line x1="2" y1="25" x2="70" y2="25" stroke="#473a2f" />
              <line x1="2" y1="47" x2="70" y2="47" stroke="#473a2f" />
              <rect x="6" y="22.5" width="40" height="5" rx="2" fill="#2563eb" />
              <rect x="44.5" y="26" width="5" height="40" rx="2" fill="#dc2626" />
            </svg>
            <div>
              <h3 className="font-display font-bold text-base text-[#f8f1e5] mb-1">
                3. Place Strategic Walls
              </h3>
              <p className="text-xs text-[#c7baa9] leading-relaxed">
                Each player starts with 10 walls. Every wall spans two adjacent edges and cannot
                overlap or cross another wall.
              </p>
            </div>
          </div>

          <div className="border-t border-white/10 pt-4 pb-1">
            <h3 className="font-display font-bold text-base text-[#f8f1e5] mb-1">
              4. Always Leave a Path
            </h3>
            <p className="text-xs text-[#c7baa9] leading-relaxed">
              You may never completely box in yourself or your opponent. Every wall is checked
              automatically so at least one legal route always stays open.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[48px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm cursor-pointer shrink-0"
        >
          Got It
        </button>
      </div>
    </div>
  );
};

export const SettingsScreen: React.FC<{
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
  playerName?: string;
  activeLegalDoc?: 'privacy' | 'terms' | null;
  onChangeLegalDoc?: (doc: 'privacy' | 'terms' | null) => void;
  learningStats?: { moves: number; matches: number };
  onResetLearning?: () => void;
}> = ({
  settings,
  onChange,
  onClose,
  playerName,
  activeLegalDoc: controlledLegalDoc,
  onChangeLegalDoc,
  learningStats,
  onResetLearning,
}) => {
  const [copiedEmail, setCopiedEmail] = React.useState(false);
  const [internalLegalDoc, setInternalLegalDoc] = React.useState<'privacy' | 'terms' | null>(null);
  const activeLegalDoc =
    controlledLegalDoc !== undefined ? controlledLegalDoc : internalLegalDoc;
  const setActiveLegalDoc = React.useCallback(
    (doc: 'privacy' | 'terms' | null) => {
      if (onChangeLegalDoc) {
        onChangeLegalDoc(doc);
      } else {
        setInternalLegalDoc(doc);
      }
    },
    [onChangeLegalDoc],
  );
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = React.useState<boolean>(() =>
    adMobService.isPrivacyOptionsRequired(),
  );
  const [privacyOptionsBusy, setPrivacyOptionsBusy] = React.useState(false);
  const [privacyOptionsError, setPrivacyOptionsError] = React.useState<string | null>(null);
  const [privacyOptionsSaved, setPrivacyOptionsSaved] = React.useState(false);
  const copyTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    setPrivacyOptionsRequired(adMobService.isPrivacyOptionsRequired());
    const unsubscribe = adMobService.onPrivacyOptionsStatusChange(() => {
      setPrivacyOptionsRequired(adMobService.isPrivacyOptionsRequired());
    });
    return () => {
      unsubscribe();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleOpenPrivacyOptions = async () => {
    if (privacyOptionsBusy) return;
    setPrivacyOptionsBusy(true);
    setPrivacyOptionsError(null);
    setPrivacyOptionsSaved(false);
    try {
      const result = await adMobService.showPrivacyOptionsForm();
      if (!result.ok) {
        setPrivacyOptionsError(
          result.errorMessage || 'Privacy options form could not be opened right now.',
        );
      } else {
        setPrivacyOptionsSaved(true);
      }
    } catch {
      setPrivacyOptionsError('Privacy options form could not be opened right now.');
    } finally {
      setPrivacyOptionsBusy(false);
      setPrivacyOptionsRequired(adMobService.isPrivacyOptionsRequired());
    }
  };

  const toggle = (key: keyof GameSettings) => {
    onChange({ ...settings, [key]: !settings[key] });
  };

  const mailtoHref = React.useMemo(
    () => buildFeedbackMailto({ playerName }),
    [playerName],
  );

  const handleCopyEmail = async () => {
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(FEEDBACK_EMAIL);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      // WebView-safe fallback using a temporary readonly textarea
      try {
        const el = document.createElement('textarea');
        el.value = FEEDBACK_EMAIL;
        el.setAttribute('readonly', '');
        el.style.position = 'fixed';
        el.style.opacity = '0';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        el.setSelectionRange(0, el.value.length);
        copied = document.execCommand('copy');
        document.body.removeChild(el);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedEmail(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedEmail(false), 2400);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-overlay-sm bg-black/60">
      <div
        className="animate-modal-in w-full max-w-md max-h-[min(90vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/30 p-5 sm:p-6 shadow-2xl"
        style={SURFACE_STYLE}
      >
        <div className="flex items-center justify-between mb-4 shrink-0">
          <h2 className="font-display text-2xl font-bold text-[#f8f1e5]">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="panel-scroll overflow-y-auto pr-1 flex flex-col gap-4">
          {/* Theme */}
          <div>
            <div className="text-xs font-semibold text-[#c7baa9] mb-2">Board Theme</div>
            <div className="grid grid-cols-2 gap-2">
              {THEME_OPTIONS.map((t) => {
                const active = settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...settings, theme: t.id })}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 transition cursor-pointer ${
                      active
                        ? 'border-[#d4a652] bg-[#d4a652]/20 text-[#f8f1e5]'
                        : 'border-white/12 text-[#c7baa9] hover:bg-white/5'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 border"
                      style={{ backgroundColor: t.swatch, borderColor: t.border }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Camera Preset */}
          <div>
            <div className="text-xs font-semibold text-[#c7baa9] mb-2">Camera View</div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'iso', label: 'Isometric' },
                  { id: 'top', label: 'Top-Down' },
                  { id: 'player', label: 'Follow Turn' },
                ] as Array<{ id: CameraPreset; label: string }>
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={settings.cameraPreset === c.id}
                  onClick={() => onChange({ ...settings, cameraPreset: c.id })}
                  className={`min-h-[44px] rounded-xl border text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    settings.cameraPreset === c.id
                      ? 'border-[#d4a652] bg-[#d4a652]/20 text-[#f8f1e5]'
                      : 'border-white/12 text-[#c7baa9] hover:bg-white/5'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Toggle switches */}
          <div className="border-t border-white/10 pt-3 flex flex-col gap-3">
            {[
              { key: 'sfxEnabled' as const, label: 'Sound Effects' },
              { key: 'musicEnabled' as const, label: 'Background Music' },
              { key: 'showLegalMoves' as const, label: 'Highlight Legal Moves' },
              { key: 'showPathHint' as const, label: 'Show Shortest Path Guide' },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between min-h-[40px]">
                <span className="text-sm text-[#e8dfd1]">{item.label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings[item.key]}
                  aria-label={item.label}
                  onClick={() => toggle(item.key)}
                  className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer ${
                    settings[item.key] ? 'bg-[#d4a652]' : 'bg-[#3c342e]'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-5 h-5 rounded-full bg-[#17120e] transition-transform ${
                      settings[item.key] ? 'left-6' : 'left-1'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>

          {/* Game Feedback (offline-safe mailto + copy fallback) */}
          <div className="border-t border-white/10 pt-3 flex flex-col gap-2.5">
            <div className="text-xs font-semibold text-[#c7baa9]">Game Feedback</div>
            <a
              href={mailtoHref}
              data-testid="send-feedback-btn"
              className="w-full min-h-[46px] px-4 rounded-xl border border-[#d4a652]/60 bg-[#d4a652]/18 hover:bg-[#d4a652]/28 text-[#f8f1e5] font-display font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Mail className="w-4 h-4 text-[#f5d27a] shrink-0" aria-hidden="true" />
              <span>Send Feedback</span>
            </a>
            <div className="rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] text-[#c7baa9]">
                  No email app configured? Contact us at:
                </div>
                <div
                  className="text-xs font-semibold text-[#f5d27a] truncate select-all"
                  data-testid="feedback-email-address"
                >
                  {FEEDBACK_EMAIL}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyEmail}
                data-testid="copy-feedback-email-btn"
                className="shrink-0 min-h-[38px] px-3 rounded-lg border border-white/15 bg-white/5 hover:bg-white/12 text-xs font-semibold text-[#f8f1e5] flex items-center gap-1.5 transition cursor-pointer"
              >
                {copiedEmail ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-300">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#c7baa9]" aria-hidden="true" />
                    <span>Copy Email</span>
                  </>
                )}
              </button>
            </div>
          </div>
          {/* Privacy & Legal (offline-safe in-app documents + SDK-gated UMP Privacy Options) */}
          <div className="border-t border-white/10 pt-3 flex flex-col gap-2">
            <div className="text-xs font-semibold text-[#c7baa9]">Privacy &amp; Legal</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="privacy-policy-btn"
                onClick={() => setActiveLegalDoc('privacy')}
                className="min-h-[44px] px-3 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs sm:text-sm font-semibold text-[#f8f1e5] flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#d4a652] shrink-0" aria-hidden="true" />
                <span>Privacy Policy</span>
              </button>
              <button
                type="button"
                data-testid="terms-of-service-btn"
                onClick={() => setActiveLegalDoc('terms')}
                className="min-h-[44px] px-3 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs sm:text-sm font-semibold text-[#f8f1e5] flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#d4a652] shrink-0" aria-hidden="true" />
                <span>Terms</span>
              </button>
            </div>
            {privacyOptionsRequired && (
              <button
                type="button"
                data-testid="privacy-options-btn"
                disabled={privacyOptionsBusy}
                onClick={handleOpenPrivacyOptions}
                className="w-full min-h-[44px] px-4 rounded-xl border border-[#d4a652]/50 bg-[#d4a652]/12 hover:bg-[#d4a652]/22 disabled:opacity-60 text-xs sm:text-sm font-semibold text-[#f8f1e5] flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#f5d27a] shrink-0" aria-hidden="true" />
                <span>{privacyOptionsBusy ? 'Opening Privacy Options...' : 'Privacy Options'}</span>
              </button>
            )}
            {privacyOptionsError && (
              <div
                role="alert"
                data-testid="privacy-options-error"
                className="rounded-xl border border-red-400/35 bg-red-950/40 px-3 py-2 text-xs text-red-200"
              >
                {privacyOptionsError}
              </div>
            )}
            {privacyOptionsSaved && !privacyOptionsError && (
              <div
                role="status"
                data-testid="privacy-options-saved"
                className="rounded-xl border border-emerald-400/30 bg-emerald-950/35 px-3 py-2 text-xs text-emerald-200"
              >
                Privacy preferences updated.
              </div>
            )}
          </div>

          {onResetLearning && (
            <div className="border-t border-white/10 pt-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#e8dfd1]">AI Learning Data</div>
                <div className="text-[11px] text-[#b4a796]">
                  {learningStats && learningStats.moves > 0
                    ? `${learningStats.moves} moves · ${learningStats.matches} matches (device only)`
                    : 'No patterns recorded yet (device only)'}
                </div>
              </div>
              <button
                type="button"
                onClick={onResetLearning}
                disabled={!learningStats || learningStats.moves === 0}
                className="shrink-0 min-h-[38px] px-3 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 disabled:opacity-45 text-xs font-semibold text-[#f8f1e5] transition cursor-pointer"
              >
                Reset
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[48px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm cursor-pointer shrink-0"
        >
          Done
        </button>
      </div>

      {activeLegalDoc && (
        <LegalDocumentModal
          title={activeLegalDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
          lastUpdated={
            activeLegalDoc === 'privacy'
              ? PRIVACY_POLICY_LAST_UPDATED
              : TERMS_OF_SERVICE_LAST_UPDATED
          }
          sections={
            activeLegalDoc === 'privacy' ? PRIVACY_POLICY_SECTIONS : TERMS_OF_SERVICE_SECTIONS
          }
          onClose={() => setActiveLegalDoc(null)}
        />
      )}
    </div>
  );
};

const LegalDocumentModal: React.FC<{
  title: string;
  lastUpdated: string;
  sections: LegalSection[];
  onClose: () => void;
}> = ({ title, lastUpdated, sections, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-overlay-sm bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="animate-modal-in w-full max-w-md max-h-[min(88vh,100%)] flex flex-col rounded-2xl border border-[#d4a652]/35 p-5 sm:p-6 shadow-2xl"
        style={SURFACE_STYLE}
      >
        <div className="flex items-center justify-between mb-1 shrink-0">
          <h3 className="font-display text-xl font-bold text-[#f8f1e5]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#c7baa9] hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>
        <div className="text-[11px] text-[#d4a652] mb-3 shrink-0" data-testid="legal-last-updated">
          Last updated: {lastUpdated}
        </div>

        <div className="panel-scroll overflow-y-auto pr-1.5 flex flex-col gap-4 text-xs sm:text-sm text-[#dfd4c5] leading-relaxed">
          {sections.map((section) => (
            <section key={section.heading}>
              <h4 className="font-display font-bold text-[#f5d27a] mb-1.5">{section.heading}</h4>
              {section.paragraphs.map((paragraph, idx) => (
                <p key={idx} className="mb-1.5 text-[#d6c9b8]">
                  {paragraph}
                </p>
              ))}
              {section.bullets && (
                <ul className="list-disc pl-5 flex flex-col gap-1 text-[#d6c9b8]">
                  {section.bullets.map((bullet, idx) => (
                    <li key={idx}>{bullet}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full min-h-[46px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm cursor-pointer shrink-0"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export const PauseMenu: React.FC<{
  onResume: () => void;
  onRestart: () => void;
  onHowToPlay: () => void;
  onSettings: () => void;
  onMainMenu: () => void;
}> = ({ onResume, onRestart, onHowToPlay, onSettings, onMainMenu }) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-overlay-compact bg-black/60">
      <div
        className="animate-modal-in w-full max-w-xs max-h-[min(92vh,100%)] overflow-y-auto panel-scroll rounded-2xl border border-[#d4a652]/30 p-6 [@media(max-height:500px)]:p-4 shadow-2xl"
        style={SURFACE_STYLE}
      >
        <h2 className="font-display text-2xl [@media(max-height:500px)]:text-lg font-bold text-[#f8f1e5] text-center mb-5 [@media(max-height:500px)]:mb-3">
          Game Paused
        </h2>

        <div className="flex flex-col gap-2.5 [@media(max-height:500px)]:gap-1.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[48px] [@media(max-height:500px)]:min-h-[40px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[46px] [@media(max-height:500px)]:min-h-[38px] rounded-xl border border-white/15 hover:bg-white/10 text-[#f5efe6] font-medium text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Match</span>
          </button>

          <button
            type="button"
            onClick={onHowToPlay}
            className="w-full min-h-[46px] [@media(max-height:500px)]:min-h-[38px] rounded-xl border border-white/15 hover:bg-white/10 text-[#f5efe6] font-medium text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>How to Play</span>
          </button>

          <button
            type="button"
            onClick={onSettings}
            className="w-full min-h-[46px] [@media(max-height:500px)]:min-h-[38px] rounded-xl border border-white/15 hover:bg-white/10 text-[#f5efe6] font-medium text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <SettingsIcon className="w-4 h-4" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="w-full min-h-[46px] [@media(max-height:500px)]:min-h-[38px] rounded-xl border border-white/10 hover:bg-white/10 text-[#c7baa9] font-medium text-sm flex items-center justify-center gap-2 cursor-pointer mt-1 [@media(max-height:500px)]:mt-0.5"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const WinnerScreen: React.FC<{
  gameState: GameState;
  gameMode: GameMode;
  aiDifficulty: AIDifficulty;
  reward?: RewardSummary | null;
  onWatchReplay?: () => void;
  onPlayAgain: () => void;
  onChangeMode: () => void;
  onMainMenu: () => void;
}> = ({
  gameState,
  gameMode,
  aiDifficulty,
  reward,
  onWatchReplay,
  onPlayAgain,
  onChangeMode,
  onMainMenu,
}) => {
  const winner = gameState.winner ?? 'blue';
  const isBlueWin = winner === 'blue';
  const elapsedSec = Math.max(
    1,
    Math.round(((gameState.endedAt ?? Date.now()) - gameState.startedAt) / 1000),
  );
  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;
  // Count walls placed during this match from move history so Daily Challenges
  // (which start with fewer than 10 walls) report accurate usage.
  const blueWallsUsed = gameState.history.filter(
    (h) => h.player === 'blue' && h.action.type === 'wall',
  ).length;
  const redWallsUsed = gameState.history.filter(
    (h) => h.player === 'red' && h.action.type === 'wall',
  ).length;
  const isVsAI = gameMode === 'ai' || gameMode === 'daily';

  const headline =
    isVsAI
      ? isBlueWin
        ? 'Victory'
        : 'AI Wins'
      : isBlueWin
        ? 'Blue Wins'
        : 'Red Wins';

  const subtitle =
    gameMode === 'daily'
      ? isBlueWin
        ? 'Daily maze challenge cleared!'
        : `${aiDifficulty.charAt(0).toUpperCase() + aiDifficulty.slice(1)} AI defended the maze.`
      : gameMode === 'ai'
        ? isBlueWin
          ? `You outsmarted ${aiDifficulty.charAt(0).toUpperCase() + aiDifficulty.slice(1)} AI.`
          : `${aiDifficulty.charAt(0).toUpperCase() + aiDifficulty.slice(1)} AI reached your goal row first.`
        : 'First pawn to cross the maze claims the crown.';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center safe-overlay bg-black/55">
      <div
        className="animate-modal-in w-full max-w-sm max-h-[min(92vh,100%)] overflow-y-auto panel-scroll rounded-2xl border border-[#d4a652]/45 p-6 shadow-2xl text-center"
        style={SURFACE_STYLE}
      >
        <div
          className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-3 ${
            isBlueWin ? 'bg-[#2563eb]/25 text-[#60a5fa]' : 'bg-[#dc2626]/25 text-[#f87171]'
          }`}
        >
          <Trophy className="w-8 h-8" />
        </div>

        <h2 className="font-display text-3xl font-extrabold text-[#f8f1e5]">{headline}</h2>
        <p className="text-sm text-[#c7baa9] mt-1 mb-4">{subtitle}</p>

        {/* Match Rewards Banner */}
        {reward && !reward.duplicatePrevented && reward.xpEarned > 0 && (
          <div className="rounded-xl border border-[#d4a652]/35 bg-[#d4a652]/12 p-3 mb-4 text-left">
            <div className="flex items-center justify-between text-xs font-mono-num">
              <span className="font-bold text-[#d4a652]">+{reward.xpEarned} XP</span>
              <span className="font-bold text-[#f8f1e5] flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-[#d4a652]" />+{reward.coinsEarned}
              </span>
            </div>
            {reward.leveledUp && (
              <div className="text-xs font-display font-bold text-[#34d399] mt-1">
                Level Up! Reached Level {reward.newLevel}
              </div>
            )}
            {reward.newlyUnlockedAchievements.length > 0 && (
              <div className="mt-2 pt-2 border-t border-[#d4a652]/20 flex flex-col gap-1">
                {reward.newlyUnlockedAchievements.map((id) => {
                  const def = ACHIEVEMENTS.find((a) => a.id === id);
                  return (
                    <div key={id} className="flex items-center gap-1.5 text-[11px] text-[#f8f1e5]">
                      <Award className="w-3.5 h-3.5 text-[#d4a652] shrink-0" />
                      <span className="font-semibold">Achievement Unlocked: {def?.title ?? id}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 border-y border-white/10 py-3.5 mb-4 font-mono-num">
          <div>
            <div className="text-lg font-bold text-[#f8f1e5]">{gameState.turnCount}</div>
            <div className="text-[11px] text-[#a99b88] font-sans">Moves</div>
          </div>
          <div>
            <div className="text-lg font-bold text-[#f8f1e5]">
              {blueWallsUsed}/{redWallsUsed}
            </div>
            <div className="text-[11px] text-[#a99b88] font-sans">Walls (B/R)</div>
          </div>
          <div>
            <div className="text-lg font-bold text-[#f8f1e5]">
              {mins}:{secs.toString().padStart(2, '0')}
            </div>
            <div className="text-[11px] text-[#a99b88] font-sans">Time</div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="w-full min-h-[48px] rounded-xl bg-[#d4a652] hover:bg-[#e1b664] text-[#17120e] font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4.5 h-4.5" />
            <span>Play Again</span>
          </button>

          {onWatchReplay && (
            <button
              type="button"
              onClick={onWatchReplay}
              className="w-full min-h-[44px] rounded-xl border border-[#d4a652]/35 hover:bg-[#d4a652]/12 text-[#f8f1e5] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <History className="w-4 h-4 text-[#d4a652]" />
              <span>Watch Replay</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onChangeMode}
              className="min-h-[44px] rounded-xl border border-white/15 hover:bg-white/10 text-[#f5efe6] text-sm font-medium cursor-pointer"
            >
              Change Mode
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="min-h-[44px] rounded-xl border border-white/15 hover:bg-white/10 text-[#f5efe6] text-sm font-medium cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
