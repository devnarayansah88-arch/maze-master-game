import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import type { PluginListenerHandle } from '@capacitor/core';
import {
  DEFAULT_SETTINGS,
  type AIDifficulty,
  type Coord,
  type DailyChallenge,
  type GameMode,
  type GameSettings,
  type GameState,
  type InitialBoardSetup,
  type InputMode,
  type MatchReplay,
  type Orientation,
  type Player,
  type PlayerProfile,
  type RewardSummary,
  type Screen,
  type SmartHint,
  type TournamentState,
} from './game/types';
import {
  applyAction,
  createInitialGameState,
  isValidPawnMove,
  undoLastTurn,
  wallValidationMessage,
} from './game/rules';
import { chooseBestLegalPawnMove, chooseSafeAIMove } from './game/ai';
import {
  analyzeHumanStrategy,
  finalizeHumanMatch,
  loadHumanLearning,
  recordHumanDecision,
  resetHumanLearning,
  rollbackHumanDecisions,
  saveHumanLearning,
  type HumanLearningMemory,
} from './game/humanLearning';
import {
  loadProfile,
  recordMatchOutcome,
  sanitizePlayerName,
  saveProfile,
} from './game/progression';
import {
  createGameStateFromSetup,
  getDailyChallenges,
  getTodayDateKey,
} from './game/challenges';
import {
  clearSavedTournament,
  createAITournament,
  createLocalTournament,
  getTournamentRoundDifficulty,
  loadTournament,
  recordTournamentRound,
  saveTournament,
} from './game/tournament';
import {
  buildReplayFromGameState,
  createDefaultInitialSetup,
  getReplayStateAtStep,
  loadReplays,
  prependReplay,
  saveReplays,
} from './game/replay';
import { computeSmartHint } from './game/hint';
import { GameBoard3D } from './components/GameBoard3D';
import { GameHud } from './components/GameHud';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  AIDifficultyScreen,
  HowToPlayScreen,
  MainMenu,
  ModeSelectionScreen,
  PauseMenu,
  SettingsScreen,
  WinnerScreen,
} from './components/OverlayScreens';
import {
  DailyChallengesScreen,
  ProfileScreen,
  ReplayHud,
  ReplaysScreen,
  TournamentResultScreen,
  TournamentSetupScreen,
} from './components/V2Screens';
import { soundEngine } from './audio/soundEngine';
import { adMobService, isAndroidNative } from './ads/admobService';
import { resolveBackNavigation } from './game/backNavigation';

const SETTINGS_STORAGE_KEY = 'maze-master-settings-v1';

const VALID_THEMES = new Set(['walnut', 'obsidian', 'jungle', 'ice', 'lava', 'galaxy']);
const VALID_PRESETS = new Set(['iso', 'top', 'player']);

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return DEFAULT_SETTINGS;
    }
    return {
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : DEFAULT_SETTINGS.sfxEnabled,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
      theme: typeof parsed.theme === 'string' && VALID_THEMES.has(parsed.theme) ? (parsed.theme as GameSettings['theme']) : DEFAULT_SETTINGS.theme,
      cameraPreset: typeof parsed.cameraPreset === 'string' && VALID_PRESETS.has(parsed.cameraPreset) ? (parsed.cameraPreset as GameSettings['cameraPreset']) : DEFAULT_SETTINGS.cameraPreset,
      showLegalMoves: typeof parsed.showLegalMoves === 'boolean' ? parsed.showLegalMoves : DEFAULT_SETTINGS.showLegalMoves,
      showPathHint: typeof parsed.showPathHint === 'boolean' ? parsed.showPathHint : DEFAULT_SETTINGS.showPathHint,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function makeMatchId(): string {
  return `match-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isAiControlledMode(mode: GameMode): boolean {
  return mode === 'ai' || mode === 'daily' || mode === 'tournament_ai';
}

export default function App() {
  const [screen, setScreen] = useState<Screen>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'menu';
  });
  const [returnScreen, setReturnScreen] = useState<Screen>('menu');
  const [activeLegalDoc, setActiveLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const [gameMode, setGameMode] = useState<GameMode>('local');
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('medium');
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState());
  const [inputMode, setInputMode] = useState<InputMode>('move');
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [aiThinking, setAiThinking] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [cameraResetNonce, setCameraResetNonce] = useState(0);
  const [cameraLocked, setCameraLocked] = useState(false);
  const [cameraZoomCommand, setCameraZoomCommand] = useState<{
    nonce: number;
    direction: 'in' | 'out';
  } | null>(null);

  // v2.0 progression & modes state
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [replays, setReplays] = useState<MatchReplay[]>(() => loadReplays());
  const [currentMatchId, setCurrentMatchId] = useState<string>(() => makeMatchId());
  const [currentInitialSetup, setCurrentInitialSetup] = useState<InitialBoardSetup>(() =>
    createDefaultInitialSetup(),
  );
  const [activeChallenge, setActiveChallenge] = useState<DailyChallenge | null>(null);
  const [tournament, setTournament] = useState<TournamentState | null>(() => loadTournament());
  const [lastReward, setLastReward] = useState<RewardSummary | null>(null);
  const [lastReplay, setLastReplay] = useState<MatchReplay | null>(null);
  const [smartHint, setSmartHint] = useState<SmartHint | null>(null);
  const [pendingWall, setPendingWall] = useState<{
    row: number;
    col: number;
    orientation: Orientation;
  } | null>(null);

  // Replay playback state
  const [activeReplay, setActiveReplay] = useState<MatchReplay | null>(null);
  const [replayStep, setReplayStep] = useState(0);
  const [replayPlaying, setReplayPlaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState<1 | 2>(1);

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const dailyChallenges = useMemo(() => getDailyChallenges(todayKey), [todayKey]);

  const toastTimerRef = useRef<number | null>(null);
  const aiTimerRef = useRef<number | null>(null);
  const winnerTimerRef = useRef<number | null>(null);
  const finalizedMatchRef = useRef<string | null>(null);
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const [learningMemory, setLearningMemory] = useState<HumanLearningMemory>(() =>
    loadHumanLearning(),
  );
  const learningRef = useRef(learningMemory);
  learningRef.current = learningMemory;
  const tournamentRef = useRef(tournament);
  tournamentRef.current = tournament;
  const cameraLockedRef = useRef(cameraLocked);
  cameraLockedRef.current = cameraLocked;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const returnScreenRef = useRef(returnScreen);
  returnScreenRef.current = returnScreen;
  const activeLegalDocRef = useRef(activeLegalDoc);
  activeLegalDocRef.current = activeLegalDoc;
  const hintAdPendingRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  }, []);

  // Persist settings & sync audio engine
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
    soundEngine.setConfig(settings.sfxEnabled, settings.musicEnabled);
  }, [settings]);

  // Persist profile
  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  // Persist replays
  useEffect(() => {
    saveReplays(replays);
  }, [replays]);

  // Persist active in-progress tournament (cleared automatically when finished/discarded)
  useEffect(() => {
    saveTournament(tournament);
  }, [tournament]);

  // Persist offline AI human-learning memory in its own isolated key
  useEffect(() => {
    saveHumanLearning(learningMemory);
  }, [learningMemory]);

  // Mirror state to body[data-state] for accessibility & browser testing
  useEffect(() => {
    if (screen === 'playing' || screen === 'replaying') {
      document.body.dataset.state = 'playing';
    } else if (screen === 'paused') {
      document.body.dataset.state = 'paused';
    } else if (screen === 'winner' || screen === 'tournament_result') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'title';
    }
  }, [screen]);

  // Unlock Web Audio on first user interaction
  useEffect(() => {
    const unlock = () => soundEngine.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  // Safely initialize AdMob (UMP consent + preload) on native Android only
  useEffect(() => {
    void adMobService.initialize();
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
      if (winnerTimerRef.current !== null) window.clearTimeout(winnerTimerRef.current);
    };
  }, []);

  const clearTimers = useCallback(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    if (winnerTimerRef.current !== null) {
      window.clearTimeout(winnerTimerRef.current);
      winnerTimerRef.current = null;
    }
    setAiThinking(false);
  }, []);

  // Ensure stale Legal modal state clears whenever leaving Settings
  useEffect(() => {
    if (screen !== 'settings' && activeLegalDoc !== null) {
      setActiveLegalDoc(null);
    }
  }, [screen, activeLegalDoc]);

  // Single central Android hardware Back Button / gesture navigation handler
  useEffect(() => {
    if (!isAndroidNative()) {
      return;
    }

    let disposed = false;
    let listenerHandle: PluginListenerHandle | null = null;

    const handleBackButton = () => {
      const currentScreen = screenRef.current;
      const action = resolveBackNavigation({
        screen: currentScreen,
        returnScreen: returnScreenRef.current,
        hasLegalModalOpen: currentScreen === 'settings' && activeLegalDocRef.current !== null,
      });

      switch (action.type) {
        case 'close_legal_modal':
          soundEngine.playUiClick();
          setActiveLegalDoc(null);
          return;

        case 'dismiss_confirmation':
          soundEngine.playUiClick();
          return;

        case 'resume_game':
          soundEngine.playUiClick();
          setScreen('playing');
          return;

        case 'pause_game':
          soundEngine.playUiClick();
          setScreen('paused');
          return;

        case 'exit_replay':
          soundEngine.playUiClick();
          setReplayPlaying(false);
          setScreen(action.target);
          return;

        case 'navigate': {
          soundEngine.playUiClick();
          if (currentScreen === 'winner') {
            clearTimers();
          } else if (currentScreen === 'tournament_result') {
            clearTimers();
            const currentTournament = tournamentRef.current;
            if (currentTournament && currentTournament.champion !== null) {
              clearSavedTournament();
              tournamentRef.current = null;
              setTournament(null);
            }
          }
          setScreen(action.target);
          return;
        }

        case 'exit_app':
          void CapacitorApp.exitApp();
          return;
      }
    };

    void CapacitorApp.addListener('backButton', handleBackButton)
      .then((handle) => {
        if (disposed) {
          void handle.remove();
          return;
        }
        listenerHandle = handle;
      })
      .catch((err) => {
        console.warn('[MAZE_MASTER][Nav] Failed to register backButton listener', err);
      });

    return () => {
      disposed = true;
      if (listenerHandle) {
        void listenerHandle.remove();
        listenerHandle = null;
      }
    };
  }, [clearTimers]);

  const finalizeCompletedMatch = useCallback(
    (
      finalState: GameState,
      mode: GameMode,
      diff: AIDifficulty,
      matchId: string,
      setup: InitialBoardSetup,
      challenge: DailyChallenge | null,
    ) => {
      if (finalState.winner === null || finalizedMatchRef.current === matchId) return;
      finalizedMatchRef.current = matchId;
      setSmartHint(null);

      // Update tournament progression if active
      let nextTournament: TournamentState | null = null;
      let isChampionWin = false;
      const activeT = tournamentRef.current;
      if ((mode === 'tournament_local' || mode === 'tournament_ai') && activeT) {
        nextTournament = recordTournamentRound(activeT, finalState.winner, finalState.turnCount);
        tournamentRef.current = nextTournament;
        setTournament(nextTournament);
        isChampionWin = nextTournament.champion === 'blue';
      }

      // Build and save match replay
      const customLabel =
        mode === 'daily' && challenge
          ? `Daily · ${challenge.title}`
          : (mode === 'tournament_local' || mode === 'tournament_ai') && activeT
            ? `${activeT.type === 'ai' ? 'AI' : 'Local'} Tournament R${activeT.currentRound}`
            : undefined;

      const replay = buildReplayFromGameState(
        matchId,
        finalState,
        mode,
        setup,
        isAiControlledMode(mode) ? diff : undefined,
        customLabel,
      );
      setLastReplay(replay);
      setReplays((prev) => prependReplay(prev, replay));

      // Award XP, coins, stats, achievements idempotently
      const wallsPlacedByBlue = finalState.history.filter(
        (h) => h.player === 'blue' && h.action.type === 'wall',
      ).length;

      const { profile: updatedProfile, reward } = recordMatchOutcome(profileRef.current, {
        matchId,
        mode,
        winner: finalState.winner,
        wallsPlacedByBlue,
        aiDifficulty: isAiControlledMode(mode) ? diff : undefined,
        dailyReward:
          mode === 'daily' && challenge
            ? {
                dateKey: challenge.dateKey,
                challengeId: challenge.id,
                xp: challenge.xpReward,
                coins: challenge.coinReward,
              }
            : undefined,
        tournamentChampionBonus: isChampionWin,
      });

      setProfile(updatedProfile);
      setLastReward(reward);

      // Link final outcome to human strategy learning (AI-controlled modes only, idempotent per matchId)
      if (isAiControlledMode(mode)) {
        const nextLearning = finalizeHumanMatch(learningRef.current, {
          matchId,
          gameMode: mode,
          difficulty: diff,
          winner: finalState.winner,
        });
        learningRef.current = nextLearning;
        setLearningMemory(nextLearning);
      }

      soundEngine.playVictory();
      const targetScreen: Screen =
        mode === 'tournament_local' || mode === 'tournament_ai' ? 'tournament_result' : 'winner';
      if (winnerTimerRef.current !== null) window.clearTimeout(winnerTimerRef.current);
      winnerTimerRef.current = window.setTimeout(() => {
        setScreen(targetScreen);
        // Natural post-match break: never interrupts active maze gameplay
        void adMobService.maybeShowInterstitialOnMatchEnd();
      }, 650);
    },
    [],
  );

  const startNewMatch = useCallback(
    (
      mode: GameMode,
      opts?: {
        diff?: AIDifficulty;
        challenge?: DailyChallenge | null;
        keepTournament?: TournamentState | null;
      },
    ) => {
      clearTimers();
      soundEngine.unlock();
      soundEngine.playUiClick();

      const nextDiff = opts?.diff ?? aiDifficulty;
      const challenge = mode === 'daily' ? (opts?.challenge ?? activeChallenge) : null;
      const nextSetup = challenge
        ? {
            positions: {
              blue: { ...challenge.setup.positions.blue },
              red: { ...challenge.setup.positions.red },
            },
            wallsLeft: { ...challenge.setup.wallsLeft },
            walls: challenge.setup.walls.map((w) => ({ ...w })),
            turn: challenge.setup.turn ?? 'blue',
          }
        : createDefaultInitialSetup();

      const initialState = challenge
        ? createGameStateFromSetup(challenge.setup)
        : createInitialGameState();

      const newId = makeMatchId();
      finalizedMatchRef.current = null;

      setGameMode(mode);
      setAiDifficulty(nextDiff);
      setActiveChallenge(challenge);
      setTournament(
        mode === 'tournament_local' || mode === 'tournament_ai'
          ? (opts?.keepTournament ?? tournamentRef.current)
          : tournamentRef.current && tournamentRef.current.champion === null
            ? tournamentRef.current
            : null,
      );
      setCurrentMatchId(newId);
      setCurrentInitialSetup(nextSetup);
      setLastReward(null);
      setLastReplay(null);
      setSmartHint(null);
      setPendingWall(null);
      setGameState(initialState);
      setInputMode('move');
      setToastMessage(null);
      if (!cameraLockedRef.current) {
        setCameraResetNonce((n) => n + 1);
      }
      setScreen('playing');
      (document.activeElement as HTMLElement | null)?.blur?.();
    },
    [clearTimers, aiDifficulty, activeChallenge],
  );

  const startLocalTournament = useCallback(
    (rounds: 3 | 5) => {
      const t = createLocalTournament(rounds);
      setTournament(t);
      tournamentRef.current = t;
      startNewMatch('tournament_local', { keepTournament: t });
    },
    [startNewMatch],
  );

  const startAITournament = useCallback(
    (rounds: 3 | 4) => {
      const t = createAITournament(rounds);
      setTournament(t);
      tournamentRef.current = t;
      const diff = getTournamentRoundDifficulty(t) ?? 'easy';
      startNewMatch('tournament_ai', { diff, keepTournament: t });
    },
    [startNewMatch],
  );

  const startNextTournamentRound = useCallback(() => {
    const t = tournamentRef.current;
    if (!t || t.champion !== null) return;
    const mode: GameMode = t.type === 'ai' ? 'tournament_ai' : 'tournament_local';
    const diff = t.type === 'ai' ? getTournamentRoundDifficulty(t) : aiDifficulty;
    startNewMatch(mode, { diff, keepTournament: t });
  }, [aiDifficulty, startNewMatch]);

  const abandonTournament = useCallback(() => {
    clearTimers();
    soundEngine.playUiClick();
    clearSavedTournament();
    tournamentRef.current = null;
    setTournament(null);
  }, [clearTimers]);

  // Trigger AI move automatically whenever it is Red's turn in an AI mode
  useEffect(() => {
    if (
      screen !== 'playing' ||
      !isAiControlledMode(gameMode) ||
      gameState.turn !== 'red' ||
      gameState.winner !== null
    ) {
      return;
    }

    setAiThinking(true);
    setSmartHint(null);
    const delayMs =
      aiDifficulty === 'easy'
        ? 460
        : aiDifficulty === 'medium'
          ? 560
          : aiDifficulty === 'hard'
            ? 620
            : 700;

    aiTimerRef.current = window.setTimeout(() => {
      const current = gameStateRef.current;
      if (current.winner !== null || current.turn !== 'red') {
        setAiThinking(false);
        return;
      }

      let aiAction = null;
      try {
        const insights = analyzeHumanStrategy(learningRef.current, aiDifficulty);
        aiAction = chooseSafeAIMove(current, aiDifficulty, Math.random, insights);
      } catch {
        aiAction = null;
      }

      // Secondary safety fallback: pick the best strategic legal pawn move if needed
      if (!aiAction) {
        aiAction = chooseBestLegalPawnMove(current, current.turn);
      }

      if (!aiAction) {
        setAiThinking(false);
        showToast('No legal moves available for AI.');
        return;
      }

      let res = applyAction(current, aiAction);
      if (!res.ok) {
        // If a selected action (e.g., wall placement) fails validation, fall back
        // to the best available legal pawn move instead of picking an arbitrary direction.
        const fallbackMove = chooseBestLegalPawnMove(current, current.turn);
        if (fallbackMove) {
          const attempt = applyAction(current, fallbackMove);
          if (attempt.ok) {
            aiAction = fallbackMove;
            res = attempt;
          }
        }
      }

      setAiThinking(false);

      if (res.ok) {
        setPendingWall(null);
        if (aiAction.type === 'move') {
          const isJump =
            Math.abs(aiAction.to.row - current.positions.red.row) +
              Math.abs(aiAction.to.col - current.positions.red.col) ===
            2;
          soundEngine.playMove(isJump);
        } else {
          soundEngine.playWallPlace();
        }
        gameStateRef.current = res.nextState;
        setGameState(res.nextState);
        if (res.nextState.winner !== null) {
          finalizeCompletedMatch(
            res.nextState,
            gameMode,
            aiDifficulty,
            currentMatchId,
            currentInitialSetup,
            activeChallenge,
          );
        }
      } else {
        showToast('AI could not complete its turn safely.');
      }
    }, delayMs);

    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [
    screen,
    gameMode,
    gameState.turn,
    gameState.winner,
    gameState.turnCount,
    aiDifficulty,
    currentMatchId,
    currentInitialSetup,
    activeChallenge,
    finalizeCompletedMatch,
    showToast,
  ]);

  // Replay playback auto-advance timer
  useEffect(() => {
    if (screen !== 'replaying' || !replayPlaying || !activeReplay) return;
    const total = activeReplay.moves.length;
    if (replayStep >= total) {
      setReplayPlaying(false);
      return;
    }
    const intervalMs = replaySpeed === 2 ? 450 : 900;
    const id = window.setInterval(() => {
      setReplayStep((prev) => {
        if (prev + 1 >= total) {
          setReplayPlaying(false);
          return total;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [screen, replayPlaying, activeReplay, replaySpeed, replayStep]);

  const handleCellClick = useCallback(
    (coord: Coord) => {
      const current = gameStateRef.current;
      if (screen !== 'playing' || aiThinking || current.winner !== null) return;
      if (isAiControlledMode(gameMode) && current.turn !== 'blue') return;

      if (!isValidPawnMove(current, current.turn, coord)) {
        return;
      }

      const prevPos = current.positions[current.turn];
      const isJump =
        Math.abs(coord.row - prevPos.row) + Math.abs(coord.col - prevPos.col) === 2;

      const res = applyAction(current, { type: 'move', to: coord });
      if (res.ok) {
        setSmartHint(null);
        setPendingWall(null);
        setInputMode('move');
        soundEngine.playMove(isJump);
        gameStateRef.current = res.nextState;
        setGameState(res.nextState);
        if (isAiControlledMode(gameMode) && current.turn === 'blue') {
          const nextLearning = recordHumanDecision(learningRef.current, {
            matchId: currentMatchId,
            gameMode,
            difficulty: aiDifficulty,
            stateBefore: current,
            player: current.turn,
            action: { type: 'move', to: coord },
          });
          if (nextLearning !== learningRef.current) {
            learningRef.current = nextLearning;
            setLearningMemory(nextLearning);
          }
        }
        if (res.nextState.winner !== null) {
          finalizeCompletedMatch(
            res.nextState,
            gameMode,
            aiDifficulty,
            currentMatchId,
            currentInitialSetup,
            activeChallenge,
          );
        }
      }
    },
    [
      screen,
      aiThinking,
      gameMode,
      aiDifficulty,
      currentMatchId,
      currentInitialSetup,
      activeChallenge,
      finalizeCompletedMatch,
    ],
  );

  const handleWallPlace = useCallback(
    (row: number, col: number, orientation: Orientation) => {
      const current = gameStateRef.current;
      if (screen !== 'playing' || aiThinking || current.winner !== null) return;
      if (isAiControlledMode(gameMode) && current.turn !== 'blue') return;

      const res = applyAction(current, {
        type: 'wall',
        wall: { row, col, orientation },
      });
      if (res.ok) {
        setSmartHint(null);
        setPendingWall(null);
        soundEngine.playWallPlace();
        gameStateRef.current = res.nextState;
        setGameState(res.nextState);
        setInputMode('move');
        if (isAiControlledMode(gameMode) && current.turn === 'blue') {
          const nextLearning = recordHumanDecision(learningRef.current, {
            matchId: currentMatchId,
            gameMode,
            difficulty: aiDifficulty,
            stateBefore: current,
            player: current.turn,
            action: { type: 'wall', wall: { row, col, orientation } },
          });
          if (nextLearning !== learningRef.current) {
            learningRef.current = nextLearning;
            setLearningMemory(nextLearning);
          }
        }
      } else {
        soundEngine.playInvalid();
        showToast(wallValidationMessage(res.reason as Parameters<typeof wallValidationMessage>[0]));
      }
    },
    [screen, aiThinking, gameMode, aiDifficulty, currentMatchId, showToast],
  );

  const handleSetInputMode = useCallback(
    (mode: InputMode, expectedPlayer?: Player) => {
      const current = gameStateRef.current;
      if (screen !== 'playing' || aiThinking || current.winner !== null) return;
      if (isAiControlledMode(gameMode) && current.turn !== 'blue') return;
      if (expectedPlayer !== undefined && expectedPlayer !== current.turn) return;

      if (mode !== 'move' && current.wallsLeft[current.turn] <= 0) {
        soundEngine.playInvalid();
        showToast('No walls remaining.');
        return;
      }
      soundEngine.playUiClick();
      setInputMode(mode);
      if (mode === 'move') {
        setPendingWall(null);
      } else {
        const nextOrientation: Orientation = mode === 'wallV' ? 'V' : 'H';
        setPendingWall((prev) => (prev ? { ...prev, orientation: nextOrientation } : null));
      }
    },
    [screen, aiThinking, gameMode, showToast],
  );

  const handleRotateWall = useCallback(
    (expectedPlayer?: Player) => {
      const current = gameStateRef.current;
      if (screen !== 'playing' || aiThinking || current.winner !== null) return;
      if (isAiControlledMode(gameMode) && current.turn !== 'blue') return;
      if (expectedPlayer !== undefined && expectedPlayer !== current.turn) return;
      if (current.wallsLeft[current.turn] <= 0) return;

      soundEngine.playUiClick();
      const nextMode: InputMode = inputMode === 'wallV' ? 'wallH' : 'wallV';
      const nextOrientation: Orientation = nextMode === 'wallV' ? 'V' : 'H';
      setInputMode(nextMode);
      setPendingWall((prev) => (prev ? { ...prev, orientation: nextOrientation } : null));
    },
    [screen, aiThinking, gameMode, inputMode],
  );

  const handleCancelWall = useCallback(
    (expectedPlayer?: Player) => {
      const current = gameStateRef.current;
      if (screen !== 'playing' || aiThinking || current.winner !== null) return;
      if (isAiControlledMode(gameMode) && current.turn !== 'blue') return;
      if (expectedPlayer !== undefined && expectedPlayer !== current.turn) return;

      soundEngine.playUiClick();
      setPendingWall(null);
      setInputMode('move');
    },
    [screen, aiThinking, gameMode],
  );

  // Ensure wall mode resets cleanly if the active player has 0 walls left
  useEffect(() => {
    if (
      (inputMode === 'wallH' || inputMode === 'wallV') &&
      gameState.wallsLeft[gameState.turn] <= 0
    ) {
      setInputMode('move');
      setPendingWall(null);
    }
  }, [inputMode, gameState.wallsLeft, gameState.turn]);

  const handleInvalidWallAttempt = useCallback(
    (reason?: string) => {
      soundEngine.playInvalid();
      showToast(wallValidationMessage(reason as Parameters<typeof wallValidationMessage>[0]));
    },
    [showToast],
  );

  const handleUndo = useCallback(() => {
    const current = gameStateRef.current;
    if (
      aiThinking ||
      screen !== 'playing' ||
      current.winner !== null ||
      current.history.length === 0
    ) {
      return;
    }
    soundEngine.playUiClick();
    setSmartHint(null);
    setPendingWall(null);
    const steps =
      isAiControlledMode(gameMode) && current.turn === 'blue' && current.history.length >= 2
        ? 2
        : 1;
    if (isAiControlledMode(gameMode)) {
      const targetTurn = Math.max(0, current.turnCount - steps);
      const nextLearning = rollbackHumanDecisions(learningRef.current, currentMatchId, targetTurn);
      if (nextLearning !== learningRef.current) {
        learningRef.current = nextLearning;
        setLearningMemory(nextLearning);
      }
    }
    setGameState((prev) => (prev.winner !== null ? prev : undoLastTurn(prev, steps)));
    setInputMode('move');
  }, [aiThinking, screen, gameMode, currentMatchId]);

  const handleRequestHint = useCallback(
    (expectedPlayer?: Player) => {
      const current = gameStateRef.current;
      if (screen !== 'playing' || aiThinking || current.winner !== null) return;
      if (isAiControlledMode(gameMode) && current.turn !== 'blue') return;
      if (expectedPlayer !== undefined && expectedPlayer !== current.turn) return;

      soundEngine.playUiClick();
      if (smartHint) {
        setSmartHint(null);
        return;
      }

      if (!isAndroidNative()) {
        const computed = computeSmartHint(current);
        if (computed) {
          setSmartHint(computed);
        } else {
          showToast('No hint available for this position.');
        }
        return;
      }

      if (hintAdPendingRef.current) return;
      hintAdPendingRef.current = true;
      const requestedTurnCount = current.turnCount;

      void adMobService
        .showRewardedAdForHint()
        .then((result) => {
          if (!result.granted) {
            if (result.reason === 'dismissed') {
              showToast('Watch the full ad to unlock a hint.');
            } else if (result.reason === 'unavailable') {
              showToast('Ad unavailable right now. Keep playing!');
            }
            return;
          }
          // Re-check match state after ad completes so reward applies only to this turn
          const latest = gameStateRef.current;
          if (latest.winner !== null || latest.turnCount !== requestedTurnCount) return;
          const computed = computeSmartHint(latest);
          if (computed) {
            setSmartHint(computed);
          } else {
            showToast('No hint available for this position.');
          }
        })
        .finally(() => {
          hintAdPendingRef.current = false;
        });
    },
    [screen, aiThinking, gameMode, smartHint, showToast],
  );

  const openReplay = useCallback(
    (replay: MatchReplay, returnTo: Screen = 'replays') => {
      clearTimers();
      soundEngine.playUiClick();
      setReturnScreen(returnTo);
      setActiveReplay(replay);
      setReplayStep(0);
      setReplayPlaying(false);
      setSmartHint(null);
      if (!cameraLockedRef.current) {
        setCameraResetNonce((n) => n + 1);
      }
      setScreen('replaying');
    },
    [clearTimers],
  );

  const handleZoomIn = useCallback(() => {
    if (cameraLockedRef.current) return;
    soundEngine.playUiClick();
    setCameraZoomCommand((prev) => ({ nonce: (prev?.nonce ?? 0) + 1, direction: 'in' }));
  }, []);

  const handleZoomOut = useCallback(() => {
    if (cameraLockedRef.current) return;
    soundEngine.playUiClick();
    setCameraZoomCommand((prev) => ({ nonce: (prev?.nonce ?? 0) + 1, direction: 'out' }));
  }, []);

  const handleToggleCameraLock = useCallback(() => {
    soundEngine.playUiClick();
    setCameraLocked((prev) => {
      const next = !prev;
      showToast(next ? 'Camera locked — position & zoom fixed' : 'Camera unlocked');
      return next;
    });
  }, [showToast]);

  const handleResetCamera = useCallback(() => {
    if (cameraLockedRef.current) return;
    soundEngine.playUiClick();
    setCameraResetNonce((n) => n + 1);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Do not hijack typing inside inputs or focused interactive controls
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (screen === 'menu' && (e.key === 'Enter' || e.key === ' ')) {
        // Respect keyboard activation when a button/link has focus
        if (tag === 'BUTTON' || tag === 'A' || el?.getAttribute('role') === 'button') {
          return;
        }
        e.preventDefault();
        startNewMatch('local');
        return;
      }
      if (screen === 'playing') {
        if (e.key === 'Escape' && (inputMode === 'wallH' || inputMode === 'wallV')) {
          e.preventDefault();
          handleCancelWall();
        } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          soundEngine.playUiClick();
          setScreen('paused');
        } else if (e.key === 'm' || e.key === 'M') {
          setSettings((s) => ({ ...s, sfxEnabled: !s.sfxEnabled }));
        } else if (e.key === '1') {
          handleSetInputMode('move');
        } else if (e.key === '2') {
          handleSetInputMode('wallH');
        } else if (e.key === '3') {
          handleSetInputMode('wallV');
        } else if ((e.key === 'r' || e.key === 'R') && (inputMode === 'wallH' || inputMode === 'wallV')) {
          e.preventDefault();
          handleRotateWall();
        } else if (e.key === 'h' || e.key === 'H') {
          e.preventDefault();
          handleRequestHint();
        } else if (e.key === 'z' || e.key === 'Z') {
          handleUndo();
        } else if (e.key === 'l' || e.key === 'L') {
          e.preventDefault();
          handleToggleCameraLock();
        } else if (e.key === '+' || e.key === '=') {
          e.preventDefault();
          handleZoomIn();
        } else if (e.key === '-' || e.key === '_') {
          e.preventDefault();
          handleZoomOut();
        }
      } else if (screen === 'paused' && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        soundEngine.playUiClick();
        setScreen('playing');
      } else if (screen === 'replaying') {
        if (e.key === 'Escape') {
          e.preventDefault();
          setReplayPlaying(false);
          setScreen(returnScreen);
        } else if (e.key === ' ') {
          e.preventDefault();
          setReplayPlaying((p) => !p);
        } else if (e.key === 'ArrowRight' && activeReplay) {
          setReplayPlaying(false);
          setReplayStep((s) => Math.min(activeReplay.moves.length, s + 1));
        } else if (e.key === 'ArrowLeft') {
          setReplayPlaying(false);
          setReplayStep((s) => Math.max(0, s - 1));
        } else if (e.key === 'l' || e.key === 'L') {
          e.preventDefault();
          handleToggleCameraLock();
        } else if (e.key === '+' || e.key === '=') {
          e.preventDefault();
          handleZoomIn();
        } else if (e.key === '-' || e.key === '_') {
          e.preventDefault();
          handleZoomOut();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    inputMode,
    startNewMatch,
    handleUndo,
    handleRequestHint,
    handleSetInputMode,
    handleRotateWall,
    handleCancelWall,
    handleZoomIn,
    handleZoomOut,
    handleToggleCameraLock,
    returnScreen,
    activeReplay,
  ]);

  const replayGameState = useMemo(() => {
    if (screen !== 'replaying' || !activeReplay) return null;
    return getReplayStateAtStep(activeReplay, replayStep);
  }, [screen, activeReplay, replayStep]);

  const displayedGameState = replayGameState ?? gameState;

  const isShowcaseMode =
    screen === 'menu' ||
    screen === 'mode_select' ||
    screen === 'ai_difficulty' ||
    screen === 'profile' ||
    screen === 'daily_challenges' ||
    screen === 'tournament_setup' ||
    screen === 'replays';

  const boardInteractive =
    screen === 'playing' &&
    !aiThinking &&
    (!isAiControlledMode(gameMode) || gameState.turn === 'blue');

  const matchBadge = useMemo(() => {
    if (gameMode === 'daily' && activeChallenge) {
      return `Daily · ${activeChallenge.title}`;
    }
    if ((gameMode === 'tournament_local' || gameMode === 'tournament_ai') && tournament) {
      return `${tournament.type === 'ai' ? 'AI Gauntlet' : 'Tournament'} · Round ${tournament.currentRound}/${tournament.totalRounds} (${tournament.scores.blue}–${tournament.scores.red})`;
    }
    return null;
  }, [gameMode, activeChallenge, tournament]);

  const todayCompleted = profile.dailyCompleted[todayKey] ?? [];

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#14110f]">
      {/* Persistent 3D Board Viewport */}
      <ErrorBoundary variant="canvas" onRetry={() => setCameraResetNonce((n) => n + 1)}>
        <GameBoard3D
          gameState={displayedGameState}
          isShowcaseMode={isShowcaseMode}
          interactive={boardInteractive}
          inputMode={inputMode}
          theme={settings.theme}
          cameraPreset={settings.cameraPreset}
          showLegalMoves={settings.showLegalMoves}
          showPathHint={settings.showPathHint}
          smartHint={screen === 'playing' ? smartHint : null}
          pendingWall={screen === 'playing' ? pendingWall : null}
          cameraResetNonce={cameraResetNonce}
          cameraLocked={cameraLocked}
          cameraZoomCommand={cameraZoomCommand}
          onCellClick={handleCellClick}
          onWallPlace={handleWallPlace}
          onPreviewWall={setPendingWall}
          onInvalidWallAttempt={handleInvalidWallAttempt}
        />
      </ErrorBoundary>

      {/* Active Gameplay HUD (hidden behind Pause, Winner, and Tournament Result overlays) */}
      {screen === 'playing' && (
        <GameHud
          gameState={gameState}
          gameMode={gameMode}
          aiDifficulty={aiDifficulty}
          aiThinking={aiThinking}
          inputMode={inputMode}
          sfxEnabled={settings.sfxEnabled}
          toastMessage={toastMessage}
          smartHint={smartHint}
          matchBadge={matchBadge}
          pendingWall={pendingWall}
          onSetInputMode={handleSetInputMode}
          onRotateWall={handleRotateWall}
          onCancelWall={handleCancelWall}
          onRequestHint={handleRequestHint}
          onDismissHint={() => setSmartHint(null)}
          onUndo={handleUndo}
          cameraLocked={cameraLocked}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onToggleCameraLock={handleToggleCameraLock}
          onResetCamera={handleResetCamera}
          onPause={() => {
            soundEngine.playUiClick();
            setScreen('paused');
          }}
          onToggleMute={() => setSettings((s) => ({ ...s, sfxEnabled: !s.sfxEnabled }))}
          onRestart={() => startNewMatch(gameMode, { diff: aiDifficulty, challenge: activeChallenge })}
        />
      )}

      {/* Replay Playback HUD */}
      {screen === 'replaying' && activeReplay && replayGameState && (
        <ReplayHud
          replay={activeReplay}
          step={replayStep}
          state={replayGameState}
          playing={replayPlaying}
          speed={replaySpeed}
          onTogglePlay={() => {
            soundEngine.playUiClick();
            if (!replayPlaying && replayStep >= activeReplay.moves.length) {
              setReplayStep(0);
              setReplayPlaying(true);
            } else {
              setReplayPlaying((p) => !p);
            }
          }}
          onStepBack={() => {
            soundEngine.playUiClick();
            setReplayPlaying(false);
            setReplayStep((s) => Math.max(0, s - 1));
          }}
          onStepForward={() => {
            soundEngine.playUiClick();
            setReplayPlaying(false);
            setReplayStep((s) => Math.min(activeReplay.moves.length, s + 1));
          }}
          onRestart={() => {
            soundEngine.playUiClick();
            setReplayPlaying(false);
            setReplayStep(0);
          }}
          onToggleSpeed={() => {
            soundEngine.playUiClick();
            setReplaySpeed((s) => (s === 1 ? 2 : 1));
          }}
          onExit={() => {
            soundEngine.playUiClick();
            setReplayPlaying(false);
            setScreen(returnScreen);
          }}
          cameraLocked={cameraLocked}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onToggleCameraLock={handleToggleCameraLock}
          onResetCamera={handleResetCamera}
        />
      )}

      {/* Screens & Modals */}
      {screen === 'menu' && (
        <MainMenu
          profile={profile}
          onLocalPlay={() => startNewMatch('local')}
          onVsAI={() => {
            soundEngine.playUiClick();
            setScreen('ai_difficulty');
          }}
          onDailyChallenges={() => {
            soundEngine.playUiClick();
            setScreen('daily_challenges');
          }}
          onTournament={() => {
            soundEngine.playUiClick();
            setScreen('tournament_setup');
          }}
          onReplays={() => {
            soundEngine.playUiClick();
            setScreen('replays');
          }}
          onProfile={() => {
            soundEngine.playUiClick();
            setScreen('profile');
          }}
          onHowToPlay={() => {
            soundEngine.playUiClick();
            setReturnScreen('menu');
            setScreen('how_to_play');
          }}
          onSettings={() => {
            soundEngine.playUiClick();
            setReturnScreen('menu');
            setScreen('settings');
          }}
        />
      )}

      {screen === 'mode_select' && (
        <ModeSelectionScreen
          onSelectLocal={() => startNewMatch('local')}
          onSelectAI={() => {
            soundEngine.playUiClick();
            setScreen('ai_difficulty');
          }}
          onBack={() => {
            soundEngine.playUiClick();
            setScreen('menu');
          }}
        />
      )}

      {screen === 'ai_difficulty' && (
        <AIDifficultyScreen
          selected={aiDifficulty}
          onSelect={(d) => {
            soundEngine.playUiClick();
            setAiDifficulty(d);
          }}
          onStart={() => startNewMatch('ai', { diff: aiDifficulty })}
          onBack={() => {
            soundEngine.playUiClick();
            setScreen('menu');
          }}
        />
      )}

      {screen === 'profile' && (
        <ProfileScreen
          profile={profile}
          onUpdateProfile={(patch) =>
            setProfile((prev) => ({
              ...prev,
              ...patch,
              ...(patch.name !== undefined
                ? { name: sanitizePlayerName(patch.name, prev.name || 'Challenger') }
                : {}),
            }))
          }
          onBack={() => {
            soundEngine.playUiClick();
            setScreen('menu');
          }}
        />
      )}

      {screen === 'daily_challenges' && (
        <DailyChallengesScreen
          challenges={dailyChallenges}
          completedIds={todayCompleted}
          onStartChallenge={(ch) => startNewMatch('daily', { diff: ch.difficulty, challenge: ch })}
          onBack={() => {
            soundEngine.playUiClick();
            setScreen('menu');
          }}
        />
      )}

      {screen === 'tournament_setup' && (
        <TournamentSetupScreen
          activeTournament={tournament}
          onResumeTournament={startNextTournamentRound}
          onAbandonTournament={abandonTournament}
          onStartLocal={startLocalTournament}
          onStartAI={startAITournament}
          onBack={() => {
            soundEngine.playUiClick();
            setScreen('menu');
          }}
        />
      )}

      {screen === 'tournament_result' && tournament && (
        <TournamentResultScreen
          tournament={tournament}
          lastReward={lastReward}
          onNextRound={startNextTournamentRound}
          onNewTournament={() => {
            clearTimers();
            soundEngine.playUiClick();
            clearSavedTournament();
            tournamentRef.current = null;
            setTournament(null);
            setScreen('tournament_setup');
          }}
          onMainMenu={() => {
            clearTimers();
            soundEngine.playUiClick();
            if (tournament.champion !== null) {
              clearSavedTournament();
              tournamentRef.current = null;
              setTournament(null);
            }
            setScreen('menu');
          }}
        />
      )}

      {screen === 'replays' && (
        <ReplaysScreen
          replays={replays}
          onPlayReplay={(rp) => openReplay(rp, 'replays')}
          onDeleteReplay={(id) => {
            soundEngine.playUiClick();
            setReplays((prev) => prev.filter((r) => r.id !== id));
          }}
          onBack={() => {
            soundEngine.playUiClick();
            setScreen('menu');
          }}
        />
      )}

      {screen === 'how_to_play' && (
        <HowToPlayScreen
          onClose={() => {
            soundEngine.playUiClick();
            setScreen(returnScreen);
          }}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          settings={settings}
          onChange={setSettings}
          playerName={profile.name}
          activeLegalDoc={activeLegalDoc}
          onChangeLegalDoc={setActiveLegalDoc}
          learningStats={{
            moves: Math.round(learningMemory.totalHumanMoves),
            matches: Math.round(learningMemory.totalMatches),
          }}
          onResetLearning={() => {
            soundEngine.playUiClick();
            const cleared = resetHumanLearning();
            learningRef.current = cleared;
            setLearningMemory(cleared);
            showToast('AI learning data reset.');
          }}
          onClose={() => {
            soundEngine.playUiClick();
            setActiveLegalDoc(null);
            setScreen(returnScreen);
          }}
        />
      )}

      {screen === 'paused' && (
        <PauseMenu
          onResume={() => {
            soundEngine.playUiClick();
            setScreen('playing');
          }}
          onRestart={() => startNewMatch(gameMode, { diff: aiDifficulty, challenge: activeChallenge })}
          onHowToPlay={() => {
            soundEngine.playUiClick();
            setReturnScreen('paused');
            setScreen('how_to_play');
          }}
          onSettings={() => {
            soundEngine.playUiClick();
            setReturnScreen('paused');
            setScreen('settings');
          }}
          onMainMenu={() => {
            clearTimers();
            soundEngine.playUiClick();
            setScreen('menu');
          }}
        />
      )}

      {screen === 'winner' && (
        <WinnerScreen
          gameState={gameState}
          gameMode={gameMode}
          aiDifficulty={aiDifficulty}
          reward={lastReward}
          onWatchReplay={lastReplay ? () => openReplay(lastReplay, 'winner') : undefined}
          onPlayAgain={() => startNewMatch(gameMode, { diff: aiDifficulty, challenge: activeChallenge })}
          onChangeMode={() => {
            soundEngine.playUiClick();
            setScreen('mode_select');
          }}
          onMainMenu={() => {
            clearTimers();
            soundEngine.playUiClick();
            setScreen('menu');
          }}
        />
      )}
    </main>
  );
}
