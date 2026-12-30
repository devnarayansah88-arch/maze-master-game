import React from 'react';
import {
  Lightbulb,
  Move,
  Pause,
  RotateCcw,
  RotateCw,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CameraControls } from './CameraControls';
import type {
  AIDifficulty,
  GameMode,
  GameState,
  InputMode,
  Orientation,
  Player,
  SmartHint,
} from '../game/types';
import {
  getShortestPathDistance,
  validateWallPlacement,
  wallValidationMessage,
} from '../game/rules';

export interface GameHudProps {
  gameState: GameState;
  gameMode: GameMode;
  aiDifficulty: AIDifficulty;
  aiThinking: boolean;
  inputMode: InputMode;
  sfxEnabled: boolean;
  toastMessage: string | null;
  smartHint?: SmartHint | null;
  matchBadge?: string | null;
  pendingWall?: { row: number; col: number; orientation: Orientation } | null;
  onSetInputMode: (mode: InputMode, player?: Player) => void;
  onRotateWall?: (player?: Player) => void;
  onCancelWall?: (player?: Player) => void;
  onRequestHint?: (player?: Player) => void;
  onDismissHint?: () => void;
  onUndo: () => void;
  cameraLocked: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleCameraLock: () => void;
  onResetCamera: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
}

const DIFF_LABELS: Record<AIDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  expert: 'Expert',
};

export const GameHud: React.FC<GameHudProps> = ({
  gameState,
  gameMode,
  aiDifficulty,
  aiThinking,
  inputMode,
  sfxEnabled,
  toastMessage,
  smartHint,
  matchBadge,
  pendingWall,
  onSetInputMode,
  onRotateWall,
  onCancelWall,
  onRequestHint,
  onDismissHint,
  onUndo,
  cameraLocked,
  onZoomIn,
  onZoomOut,
  onToggleCameraLock,
  onResetCamera,
  onPause,
  onToggleMute,
  onRestart,
}) => {
  const blueDist = getShortestPathDistance(gameState.walls, gameState.positions.blue, 'blue');
  const redDist = getShortestPathDistance(gameState.walls, gameState.positions.red, 'red');

  const isVsAI = gameMode === 'ai' || gameMode === 'daily' || gameMode === 'tournament_ai';
  const isLocalTwoPlayer = gameMode === 'local' || gameMode === 'tournament_local';
  const activePlayer: Player = gameState.turn;
  const activeIsBlue = activePlayer === 'blue';
  const activeWallsLeft = gameState.wallsLeft[activePlayer];
  const isHumanTurn = gameState.winner === null && !aiThinking && (!isVsAI || activeIsBlue);
  const canUndo = gameState.winner === null && gameState.history.length > 0 && !aiThinking;
  const isWallMode =
    isHumanTurn && activeWallsLeft > 0 && (inputMode === 'wallH' || inputMode === 'wallV');
  const wallOrientation: Orientation = inputMode === 'wallV' ? 'V' : 'H';

  const pendingValidation =
    isWallMode && pendingWall
      ? validateWallPlacement(
          gameState,
          pendingWall.row,
          pendingWall.col,
          pendingWall.orientation,
          activePlayer,
        )
      : null;

  // Inline validation text (shown strictly inside perimeter status strip, never over the board)
  const invalidPendingReason =
    isWallMode && pendingWall && pendingValidation && !pendingValidation.valid
      ? wallValidationMessage(pendingValidation.reason)
      : null;

  const statusNotice = toastMessage ?? invalidPendingReason;

  // Strictly show ONLY the active player's Control Panel (Blue at bottom, Red at top in Local 2P)
  // All wall controls (H, V, Rotate, Cancel) live together inside this single panel outside the board.
  const showRedTopControls = isLocalTwoPlayer && !activeIsBlue && isHumanTurn;
  const showBlueBottomControls = activeIsBlue && isHumanTurn;
  const showSmartHint = Boolean(smartHint && !aiThinking && gameState.winner === null);

  const renderSmartHintBanner = (compact: boolean) => {
    if (!smartHint) return null;
    return (
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-auto w-full rounded-xl border border-[#34d399]/55 text-[#d1fae5] shadow-lg flex items-center gap-1.5 ${
          compact
            ? 'max-w-[460px] px-2.5 py-1 text-[11px] leading-tight'
            : 'max-w-md px-3 py-2 text-xs sm:text-sm gap-2'
        }`}
        style={{ backgroundColor: 'rgba(6, 40, 30, 0.94)' }}
      >
        <Lightbulb className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#34d399] shrink-0`} />
        <span className={`flex-1 min-w-0 ${compact ? 'truncate' : 'leading-snug'}`}>
          <strong className="text-[#6ee7b7]">Hint:</strong> {smartHint.reason}
        </span>
        {onDismissHint && (
          <button
            type="button"
            onClick={onDismissHint}
            aria-label="Dismiss hint"
            className={`${compact ? 'w-6 h-6' : 'w-7 h-7'} rounded-lg flex items-center justify-center text-[#a7f3d0] hover:bg-white/10 shrink-0 cursor-pointer`}
          >
            <X className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          </button>
        )}
      </div>
    );
  };

  // Renders the single unified Control Panel strictly scoped to `player`
  const renderPlayerControlDock = (player: Player) => {
    const isBlue = player === 'blue';
    const wallsLeft = gameState.wallsLeft[player];
    const activeAccent = isBlue ? 'bg-[#1d6fff] text-white' : 'bg-[#e51731] text-white';
    const dockBorder = isBlue ? 'border-[#3b82f6]/45' : 'border-[#ef4444]/45';
    const dockBg = isBlue ? 'rgba(12, 22, 38, 0.95)' : 'rgba(38, 14, 18, 0.95)';
    const labelText = isBlue ? 'Blue' : 'Red';
    const wallModeAccent = isBlue
      ? 'border-[#60a5fa]/45 bg-[#1e3a5f]/85 hover:bg-[#254b7a] text-[#eff6ff]'
      : 'border-[#f87171]/45 bg-[#581c24]/85 hover:bg-[#6f232d] text-[#fef2f2]';

    return (
      <div
        role="region"
        aria-label={`${labelText} player controls`}
        className={`pointer-events-auto flex flex-wrap md:flex-nowrap items-center justify-center gap-1 sm:gap-1.5 [@media(max-height:500px)]:gap-0.5 px-1.5 py-1 sm:p-1.5 [@media(max-height:500px)]:py-0.5 [@media(max-height:500px)]:px-1 rounded-2xl border shadow-[0_12px_32px_rgba(0,0,0,0.68)] max-w-full ${dockBorder}`}
        style={{ backgroundColor: dockBg }}
      >
        {/* Active Player Badge (desktop portrait/normal height only — hidden on compact landscape) */}
        <span
          className={`hidden sm:inline [@media(max-height:500px)]:hidden text-xs font-bold px-2 whitespace-nowrap shrink-0 ${
            isBlue ? 'text-[#93c5fd]' : 'text-[#fca5a5]'
          }`}
        >
          {labelText} ({wallsLeft}w)
        </span>

        {/* Primary Move & Wall Controls Group: Move, H, V, Rotate, Cancel */}
        <div
          role="group"
          aria-label={`${labelText} wall and move controls`}
          className="flex items-center justify-center gap-1 sm:gap-1"
        >
          {/* Move Mode */}
          <button
            type="button"
            onClick={() => onSetInputMode('move', player)}
            aria-pressed={inputMode === 'move'}
            aria-label={`${labelText} move pawn`}
            className={`min-h-[40px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] px-2 sm:px-3 rounded-xl flex items-center gap-1 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
              inputMode === 'move' ? activeAccent : 'text-[#f2ece4] hover:bg-white/10'
            }`}
          >
            <Move className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Move</span>
          </button>

          {/* Horizontal Wall (H) */}
          <button
            type="button"
            disabled={wallsLeft <= 0}
            onClick={() => onSetInputMode('wallH', player)}
            aria-pressed={inputMode === 'wallH'}
            aria-label={`${labelText} horizontal wall`}
            title="Horizontal Wall (2)"
            className={`min-h-[40px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] px-2 sm:px-3 rounded-xl flex items-center gap-1 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              inputMode === 'wallH' ? activeAccent : 'text-[#f2ece4] hover:bg-white/10'
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
              <rect x="1.5" y="6.2" width="13" height="3.6" rx="1.2" fill="currentColor" />
            </svg>
            <span className="lg:hidden">H</span>
            <span className="hidden lg:inline">Wall H</span>
          </button>

          {/* Vertical Wall (V) */}
          <button
            type="button"
            disabled={wallsLeft <= 0}
            onClick={() => onSetInputMode('wallV', player)}
            aria-pressed={inputMode === 'wallV'}
            aria-label={`${labelText} vertical wall`}
            title="Vertical Wall (3)"
            className={`min-h-[40px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] px-2 sm:px-3 rounded-xl flex items-center gap-1 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              inputMode === 'wallV' ? activeAccent : 'text-[#f2ece4] hover:bg-white/10'
            }`}
          >
            <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
              <rect x="6.2" y="1.5" width="3.6" height="13" rx="1.2" fill="currentColor" />
            </svg>
            <span className="lg:hidden">V</span>
            <span className="hidden lg:inline">Wall V</span>
          </button>

          {/* Rotate Wall (inside Control Panel, outside board) */}
          {onRotateWall && (
            <button
              type="button"
              disabled={!isWallMode}
              onClick={() => onRotateWall(player)}
              aria-label={`${labelText} rotate wall orientation`}
              title="Rotate Wall (R)"
              className={`min-h-[40px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] px-2 sm:px-2.5 rounded-xl border flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                isWallMode
                  ? `${wallModeAccent} cursor-pointer`
                  : 'border-white/10 bg-white/[0.04] text-[#9b9082] opacity-45 cursor-not-allowed'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5 shrink-0" />
              <span>Rotate</span>
            </button>
          )}

          {/* Cancel Wall Placement (inside Control Panel, outside board) */}
          {onCancelWall && (
            <button
              type="button"
              disabled={!isWallMode}
              onClick={() => onCancelWall(player)}
              aria-label={`${labelText} cancel wall placement`}
              title="Cancel Wall (Esc)"
              className={`min-h-[40px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] px-2 sm:px-2.5 rounded-xl border flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                isWallMode
                  ? 'border-white/25 bg-black/45 hover:bg-white/15 text-[#f5efe6] cursor-pointer'
                  : 'border-white/10 bg-white/[0.04] text-[#9b9082] opacity-45 cursor-not-allowed'
              }`}
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>Cancel</span>
            </button>
          )}
        </div>

        <div className="hidden md:block w-px h-6 bg-white/15 mx-0.5 shrink-0" aria-hidden="true" />

        {/* Utility Controls Group: Hint, Undo, Reset Camera */}
        <div className="flex items-center justify-center gap-1 pt-0.5 md:pt-0 border-t border-white/10 md:border-t-0 w-full md:w-auto">
          <span
            className={`sm:hidden text-[11px] font-bold mr-auto pl-1.5 whitespace-nowrap ${
              isBlue ? 'text-[#93c5fd]' : 'text-[#fca5a5]'
            }`}
          >
            {labelText} · {wallsLeft}w
          </span>

          {/* Smart Hint */}
          {onRequestHint && (
            <button
              type="button"
              onClick={() => onRequestHint(player)}
              aria-label="Show smart hint"
              aria-pressed={Boolean(smartHint)}
              title="Smart Hint (H)"
              className={`min-h-[36px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] px-2.5 [@media(max-height:500px)]:px-2 sm:px-3 rounded-xl flex items-center justify-center gap-1 text-xs font-semibold transition cursor-pointer shrink-0 ${
                smartHint
                  ? 'bg-[#059669]/35 text-[#6ee7b7] border border-[#34d399]/50'
                  : 'text-[#6ee7b7] hover:bg-[#059669]/20'
              }`}
            >
              <Lightbulb className="w-4 h-4 shrink-0" />
              <span className="[@media(max-height:500px)]:hidden">Hint</span>
            </button>
          )}

          {/* Undo */}
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            aria-label="Undo last turn"
            title="Undo (Z)"
            className="min-h-[36px] [@media(max-height:500px)]:min-h-[34px] sm:min-h-[42px] min-w-[38px] sm:min-w-[40px] rounded-xl flex items-center justify-center text-[#d9cfc0] hover:bg-white/10 disabled:opacity-35 transition cursor-pointer shrink-0"
          >
            <Undo2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
      {/* Top Perimeter Strip: Player Counters + Inline Red Control Panel (in landscape) + Utility Buttons */}
      <div className="w-full px-2 pt-2 sm:px-4 sm:pt-3 [@media(max-height:500px)]:pt-1.5 flex flex-col gap-1">
        <div className="w-full flex items-center justify-between gap-2">
          {/* Dual Player Readout Panel */}
          <div
            className="pointer-events-auto shrink-0 flex items-stretch rounded-xl overflow-hidden border border-[#d4a652]/25 shadow-[0_8px_28px_rgba(0,0,0,0.55)]"
            style={{ backgroundColor: 'rgba(20, 16, 13, 0.92)' }}
          >
            {/* Blue Player Readout */}
            <div
              className={`px-2.5 py-1.5 sm:px-4 sm:py-2 [@media(max-height:500px)]:px-2 [@media(max-height:500px)]:py-1 flex items-center gap-2 [@media(max-height:500px)]:gap-1.5 transition-colors border-b-2 ${
                activeIsBlue
                  ? 'bg-[#1d6fff]/22 border-[#60a5fa]'
                  : 'border-transparent opacity-70'
              }`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
                <circle cx="12" cy="7" r="4" fill="#3b8aff" />
                <path d="M7 20h10l-1.5-8h-7L7 20z" fill="#1259f5" stroke="#93c5fd" strokeWidth="1" />
              </svg>
              <div className="leading-tight">
                <div className="text-[11px] font-semibold tracking-wide text-[#93c5fd] whitespace-nowrap">
                  Blue{isVsAI ? ' (You)' : ''}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#f5efe6] font-mono-num">
                  <span title="Walls remaining">{gameState.wallsLeft.blue}w</span>
                  <span className="text-[#8a7c6b]" aria-hidden="true">·</span>
                  <span title="Shortest path steps" className="text-[#c7baa9]">
                    {blueDist}d
                  </span>
                </div>
              </div>
            </div>

            <div className="w-px bg-[#d4a652]/20" aria-hidden="true" />

            {/* Red Player Readout */}
            <div
              className={`px-2.5 py-1.5 sm:px-4 sm:py-2 [@media(max-height:500px)]:px-2 [@media(max-height:500px)]:py-1 flex items-center gap-2 [@media(max-height:500px)]:gap-1.5 transition-colors border-b-2 ${
                !activeIsBlue
                  ? 'bg-[#e51731]/24 border-[#ff4d63]'
                  : 'border-transparent opacity-70'
              }`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
                <circle cx="12" cy="7" r="4" fill="#ff4d63" />
                <path d="M7 20h10l-1.5-8h-7L7 20z" fill="#e51731" stroke="#fda4af" strokeWidth="1" />
              </svg>
              <div className="leading-tight">
                <div className="text-[11px] font-semibold tracking-wide text-[#fca5a5] whitespace-nowrap">
                  {isVsAI ? `AI ${DIFF_LABELS[aiDifficulty]}` : 'Red'}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#f5efe6] font-mono-num">
                  <span title="Walls remaining">{gameState.wallsLeft.red}w</span>
                  <span className="text-[#8a7c6b]" aria-hidden="true">·</span>
                  <span title="Shortest path steps" className="text-[#c7baa9]">
                    {redDist}d
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Inline Red Control Panel on compact landscape viewports so top rack never overlaps */}
          {showRedTopControls && (
            <div className="hidden [@media(max-height:500px)]:flex flex-1 justify-center min-w-0">
              {renderPlayerControlDock('red')}
            </div>
          )}

          {/* Compact landscape Smart Hint sits in the empty top-center gap (zero vertical cost, no board overlap) */}
          {!showRedTopControls && showSmartHint && (
            <div className="hidden [@media(max-height:500px)]:flex flex-1 justify-center min-w-0 px-1">
              {renderSmartHintBanner(true)}
            </div>
          )}

          {/* Right Utility Buttons */}
          <div className="pointer-events-auto shrink-0 flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={sfxEnabled ? 'Mute sound' : 'Unmute sound'}
              className="w-10 h-10 sm:w-11 sm:h-11 [@media(max-height:500px)]:w-9 [@media(max-height:500px)]:h-9 rounded-xl flex items-center justify-center border border-[#d4a652]/25 text-[#f5efe6] hover:bg-[#2a211b] active:scale-95 transition cursor-pointer shadow-[0_6px_20px_rgba(0,0,0,0.45)]"
              style={{ backgroundColor: 'rgba(20, 16, 13, 0.92)' }}
            >
              {sfxEnabled ? <Volume2 className="w-4.5 h-4.5" /> : <VolumeX className="w-4.5 h-4.5 text-[#f87171]" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              aria-label="Restart match"
              className="hidden sm:flex [@media(max-height:500px)]:hidden w-11 h-11 rounded-xl items-center justify-center border border-[#d4a652]/25 text-[#f5efe6] hover:bg-[#2a211b] active:scale-95 transition cursor-pointer shadow-[0_6px_20px_rgba(0,0,0,0.45)]"
              style={{ backgroundColor: 'rgba(20, 16, 13, 0.92)' }}
            >
              <RotateCcw className="w-4.5 h-4.5" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause game"
              className="w-10 h-10 sm:w-11 sm:h-11 [@media(max-height:500px)]:w-9 [@media(max-height:500px)]:h-9 rounded-xl flex items-center justify-center border border-[#d4a652]/25 text-[#f5efe6] hover:bg-[#2a211b] active:scale-95 transition cursor-pointer shadow-[0_6px_20px_rgba(0,0,0,0.45)]"
              style={{ backgroundColor: 'rgba(20, 16, 13, 0.92)' }}
            >
              <Pause className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* ONLY Red's Control Panel on portrait/desktop (hidden on compact landscape where it sits inline above) */}
        {showRedTopControls && (
          <div className="w-full flex [@media(max-height:500px)]:hidden justify-center mt-0.5">
            {renderPlayerControlDock('red')}
          </div>
        )}

        {/* Mobile Portrait Row: optional match badge (left) + Camera Controls (right) above board */}
        <div className="w-full flex items-center justify-between gap-2">
          {matchBadge ? (
            <div
              className="px-2.5 py-1 rounded-lg border border-[#d4a652]/30 text-[11px] font-semibold text-[#d4a652] truncate min-w-0"
              style={{ backgroundColor: 'rgba(20, 16, 13, 0.88)' }}
            >
              {matchBadge}
            </div>
          ) : (
            <div />
          )}

          <div className="flex md:hidden [@media(max-height:500px)]:hidden shrink-0">
            <CameraControls
              orientation="horizontal"
              cameraLocked={cameraLocked}
              onZoomIn={onZoomIn}
              onZoomOut={onZoomOut}
              onToggleLock={onToggleCameraLock}
              onResetCamera={onResetCamera}
            />
          </div>
        </div>
      </div>

      {/* Desktop & Landscape Right-Edge Camera Controls Rail (always visible regardless of turn) */}
      <div className="hidden md:flex [@media(max-height:500px)]:flex fixed right-2 sm:right-3.5 top-1/2 -translate-y-1/2 z-20 pointer-events-none">
        <CameraControls
          orientation="vertical"
          cameraLocked={cameraLocked}
          onZoomIn={onZoomIn}
          onZoomOut={onZoomOut}
          onToggleLock={onToggleCameraLock}
          onResetCamera={onResetCamera}
        />
      </div>

      {/* Bottom Perimeter Area: Validation Notice / Smart Hint / AI Thinking / Turn Label + Blue Control Panel */}
      <div className="w-full px-2 pb-2 sm:px-4 sm:pb-4 [@media(max-height:500px)]:pb-1.5 flex flex-col items-center gap-1.5 [@media(max-height:500px)]:gap-1">
        {statusNotice && (() => {
          const isCameraNotice = statusNotice.startsWith('Camera ');
          return (
            <div
              role="status"
              aria-live="polite"
              className={`px-3.5 py-1.5 rounded-lg border text-xs sm:text-sm font-medium shadow-lg text-center max-w-md ${
                isCameraNotice
                  ? 'border-[#d4a652]/55 text-[#f8f1e5]'
                  : 'border-[#f87171]/50 text-[#fecaca]'
              }`}
              style={{
                backgroundColor: isCameraNotice
                  ? 'rgba(28, 22, 16, 0.94)'
                  : 'rgba(42, 16, 16, 0.94)',
              }}
            >
              {statusNotice}
            </div>
          );
        })()}

        {/* Portrait & desktop Smart Hint banner (hidden on compact landscape where it occupies empty dock slots) */}
        {showSmartHint && (
          <div className="w-full flex justify-center [@media(max-height:500px)]:hidden">
            {renderSmartHintBanner(false)}
          </div>
        )}

        {aiThinking && (
          <div
            role="status"
            aria-live="polite"
            className="px-4 py-1.5 rounded-xl border border-[#f87171]/40 shadow-lg flex flex-col items-center gap-1 min-w-[168px]"
            style={{ backgroundColor: 'rgba(24, 15, 15, 0.94)' }}
          >
            <span className="text-xs font-semibold tracking-wide text-[#fca5a5]">
              AI Thinking ({DIFF_LABELS[aiDifficulty]})…
            </span>
            <div className="w-full h-1 rounded-full bg-[#3a1f1f] overflow-hidden">
              <div className="h-full w-2/5 rounded-full bg-[#f87171] animate-thinking-bar" />
            </div>
          </div>
        )}

        {/* Active Turn Label */}
        {!aiThinking && gameState.winner === null && (
          <div
            className="px-3 py-1 [@media(max-height:500px)]:py-0.5 rounded-lg text-[11px] sm:text-xs font-medium tracking-wide border border-white/10 text-center"
            style={{ backgroundColor: 'rgba(18, 14, 11, 0.88)' }}
          >
            <span className={activeIsBlue ? 'text-[#93c5fd]' : 'text-[#fca5a5]'}>
              {activeIsBlue ? 'Blue’s turn' : isVsAI ? 'AI’s turn' : 'Red’s turn'}
            </span>
            <span className="mx-1.5 text-[#7a6d5d]" aria-hidden="true">·</span>
            <span className="text-[#c7baa9] font-mono-num">
              Turn {gameState.turnCount + 1}
            </span>
            <span className="mx-1.5 text-[#7a6d5d]" aria-hidden="true">·</span>
            <span className="text-[#c7baa9]">
              {inputMode === 'move'
                ? 'Tap a glowing tile'
                : activeWallsLeft <= 0
                  ? 'No walls left'
                  : wallOrientation === 'H'
                    ? 'Horizontal · Tap board to place'
                    : 'Vertical · Tap board to place'}
            </span>
          </div>
        )}

        {/* ONLY Blue's Control Panel (on compact landscape Red's turn, reuse empty bottom slot for Smart Hint) */}
        <div className="w-full flex justify-center min-h-[46px] [@media(max-height:500px)]:min-h-[38px]">
          {showBlueBottomControls && renderPlayerControlDock('blue')}
          {showRedTopControls && showSmartHint && (
            <div className="hidden [@media(max-height:500px)]:flex w-full justify-center items-center px-1">
              {renderSmartHintBanner(true)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
