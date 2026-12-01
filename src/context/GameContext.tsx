import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { HABITAT_ASSET_MAP } from '../data/habitatAssets';
import { createInitialGameState } from '../data/seedData';
import { evaluateDiscoveries, getGameDay } from '../game/discoveries/discoveryEngine';
import { breedOddlings, BreedingResult } from '../game/genetics/geneticsEngine';
import { applyFeedAction, applyPetAction, applyPlayAction } from '../game/needs/needsEngine';
import { stepSimulationTick } from '../game/simulation/simulationEngine';
import { audioService } from '../services/audioService';
import {
  clearSavedGame,
  hasSavedGameSync,
  loadSavedGameState,
  saveGameState,
} from '../services/saveService';
import { Creature, CreatureTraits, PersonalityType } from '../types/creature';
import { GameSpeed, GameState, PlayerSettings } from '../types/gameState';
import { HabitatObject, HabitatObjectType } from '../types/habitat';
import { createId } from '../utils/random';
import { checkPlacementValid, clampToIslandBounds, validateCreatureName } from '../utils/validation';

interface HabitatHistory {
  past: HabitatObject[][];
  future: HabitatObject[][];
}

interface GameContextValue {
  state: GameState;
  loaded: boolean;
  hasExistingSave: boolean;
  selectedCreatureId: string | null;
  setSelectedCreatureId: (id: string | null) => void;
  focusCreatureId: string | null;
  requestFocusCreature: (id: string | null) => void;
  resetCamToken: number;
  requestResetCamera: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Lifecycle
  startGame: (mode: 'new' | 'continue') => Promise<void>;
  completeOnboarding: () => void;
  setGameSpeed: (speed: GameSpeed) => void;

  // Creature actions
  createCreature: (input: {
    name: string;
    traits: CreatureTraits;
    personality: PersonalityType;
  }) => { ok: boolean; error?: string; creature?: Creature };
  feedCreature: (id: string) => void;
  playWithCreature: (id: string) => void;
  petCreature: (id: string) => void;
  renameCreature: (id: string, name: string) => { ok: boolean; error?: string };
  toggleFavourite: (id: string) => void;
  syncCreaturePositions: (
    updates: Record<
      string,
      {
        x: number;
        z: number;
        rotationY: number;
        state: Creature['behaviorState'];
        activity?: string;
        socialized?: boolean;
      }
    >,
  ) => void;

  // Habitat Builder actions
  placeHabitatObject: (type: HabitatObjectType, x: number, z: number, rotationY: number) => { ok: boolean; reason?: string; object?: HabitatObject };
  moveHabitatObject: (id: string, x: number, z: number) => void;
  rotateHabitatObject: (id: string, deltaRad: number) => void;
  duplicateHabitatObject: (id: string) => { ok: boolean; reason?: string };
  removeHabitatObject: (id: string) => void;
  undoHabitat: () => void;
  redoHabitat: () => void;
  canUndoHabitat: boolean;
  canRedoHabitat: boolean;
  renameHabitat: (name: string) => void;

  // Breeding
  performBreeding: (parentAId: string, parentBId: string, offspringName?: string) => BreedingResult | null;

  // Settings & Save
  updateSettings: (partial: Partial<PlayerSettings>) => void;
  toggleMute: () => void;
  manualSave: () => Promise<void>;
  importSaveState: (next: GameState) => Promise<void>;
  resetAllData: () => Promise<void>;
}

const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<GameState>(() => createInitialGameState());
  const [loaded, setLoaded] = useState(false);
  const [hasExistingSave, setHasExistingSave] = useState(() => hasSavedGameSync());
  const [selectedCreatureId, setSelectedCreatureId] = useState<string | null>(null);
  const [focusCreatureId, setFocusCreatureId] = useState<string | null>(null);
  const [resetCamToken, setResetCamToken] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<HabitatHistory>({ past: [], future: [] });

  const toastTimerRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  // Load saved game on boot
  useEffect(() => {
    let active = true;
    loadSavedGameState()
      .then((saved) => {
        if (!active) return;
        if (saved) {
          setState(saved);
          setHasExistingSave(true);
          audioService.applySettings(saved.settings.audio);
        }
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Controlled simulation tick every 1 second (pauses cleanly when tab is hidden)
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      setState((prev) => {
        if (!prev.hasStarted || prev.gameSpeed === 0) return prev;
        const next = stepSimulationTick(prev, 1.0);
        if (next.discoveries.length > prev.discoveries.length) {
          audioService.playDiscovery();
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Debounced autosave when meaningful collections change
  useEffect(() => {
    if (!loaded || !state.hasStarted) return;
    const timer = window.setTimeout(() => {
      void saveGameState(state);
      setHasExistingSave(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, [
    loaded,
    state.hasStarted,
    state.creatures.length,
    state.habitat.objects.length,
    state.habitat.name,
    state.discoveries.length,
    state.onboardingCompleted,
    state.settings,
    state.stats.totalFeedCount,
    state.stats.totalPlayCount,
    state.stats.totalBreedsCount,
  ]);

  const startGame = useCallback(async (mode: 'new' | 'continue') => {
    audioService.unlock();
    audioService.playClick();
    if (mode === 'new') {
      const fresh = createInitialGameState();
      const started = { ...fresh, hasStarted: true };
      setState(started);
      setHistory({ past: [], future: [] });
      setSelectedCreatureId(null);
      await saveGameState(started);
      setHasExistingSave(true);
    } else {
      const saved = await loadSavedGameState();
      if (saved) {
        setState({ ...saved, hasStarted: true });
      } else {
        setState((prev) => ({ ...prev, hasStarted: true }));
      }
    }
  }, []);

  const completeOnboarding = useCallback(() => {
    audioService.playClick();
    setState((prev) => ({ ...prev, onboardingCompleted: true }));
  }, []);

  const setGameSpeed = useCallback((speed: GameSpeed) => {
    audioService.playClick();
    setState((prev) => ({ ...prev, gameSpeed: speed }));
  }, []);

  const requestFocusCreature = useCallback((id: string | null) => {
    setFocusCreatureId(id);
  }, []);

  const requestResetCamera = useCallback(() => {
    audioService.playClick();
    setFocusCreatureId(null);
    setResetCamToken((t) => t + 1);
  }, []);

  const createCreature = useCallback(
    (input: { name: string; traits: CreatureTraits; personality: PersonalityType }) => {
      const check = validateCreatureName(input.name);
      if (!check.valid) {
        return { ok: false, error: check.error };
      }
      const now = Date.now();
      const angle = Math.random() * Math.PI * 2;
      const dist = 1.0 + Math.random() * 2.5;
      const pos = clampToIslandBounds(Math.cos(angle) * dist, Math.sin(angle) * dist);

      const newCreature: Creature = {
        id: createId('oddling'),
        name: check.trimmed,
        traits: { ...input.traits },
        personality: input.personality,
        needs: {
          hunger: 88,
          energy: 92,
          happiness: 94,
          curiosity: 82,
          socialComfort: 85,
        },
        growthStage: 'baby',
        ageSeconds: 0,
        isFavourite: false,
        createdByPlayer: true,
        isOffspring: false,
        parentIds: null,
        generation: 1,
        discoveredAt: now,
        position: { x: pos.x, z: pos.z, rotationY: Math.random() * Math.PI * 2 },
        behaviorState: 'playing',
        lastReaction: { type: 'born', timestamp: now },
        recentActivity: 'Arrived in the meadow!',
      };

      setState((prev) => {
        const gameDay = getGameDay(prev.gameTimeMinutes);
        const draft: GameState = {
          ...prev,
          hasStarted: true,
          creatures: [...prev.creatures, newCreature],
          journal: [
            {
              id: createId('evt'),
              type: 'created' as const,
              creatureId: newCreature.id,
              creatureName: newCreature.name,
              description: `Created ${newCreature.name}, a ${newCreature.personality} ${newCreature.traits.bodyType}!`,
              timestamp: now,
              gameDay,
            },
            ...prev.journal,
          ].slice(0, 80),
        };
        const evalRes = evaluateDiscoveries(draft, now);
        return {
          ...draft,
          discoveries: evalRes.discoveries,
          journal: [...evalRes.newEvents, ...draft.journal].slice(0, 80),
        };
      });

      audioService.playCreateCelebration();
      setSelectedCreatureId(newCreature.id);
      setFocusCreatureId(newCreature.id);
      showToast(`${newCreature.name} joined your meadow!`);
      return { ok: true, creature: newCreature };
    },
    [showToast],
  );

  const feedCreature = useCallback(
    (id: string) => {
      audioService.playFeed();
      const now = Date.now();
      setState((prev) => {
        const target = prev.creatures.find((c) => c.id === id);
        if (!target) return prev;
        const gameDay = getGameDay(prev.gameTimeMinutes);
        const draft: GameState = {
          ...prev,
          creatures: prev.creatures.map((c) => (c.id === id ? applyFeedAction(c) : c)),
          habitat: { ...prev.habitat, foodSupply: Math.max(10, prev.habitat.foodSupply - 4) },
          stats: { ...prev.stats, totalFeedCount: prev.stats.totalFeedCount + 1 },
          journal: [
            {
              id: createId('evt'),
              type: 'fed' as const,
              creatureId: target.id,
              creatureName: target.name,
              description: `${target.name} munched on fresh meadow berries.`,
              timestamp: now,
              gameDay,
            },
            ...prev.journal,
          ].slice(0, 80),
        };
        const evalRes = evaluateDiscoveries(draft, now);
        if (evalRes.newlyUnlockedIds.length > 0) audioService.playDiscovery();
        return {
          ...draft,
          discoveries: evalRes.discoveries,
          journal: [...evalRes.newEvents, ...draft.journal].slice(0, 80),
        };
      });
    },
    [],
  );

  const playWithCreature = useCallback((id: string) => {
    audioService.playPlay();
    const now = Date.now();
    setState((prev) => {
      const target = prev.creatures.find((c) => c.id === id);
      if (!target) return prev;
      const gameDay = getGameDay(prev.gameTimeMinutes);
      return {
        ...prev,
        creatures: prev.creatures.map((c) => (c.id === id ? applyPlayAction(c) : c)),
        stats: { ...prev.stats, totalPlayCount: prev.stats.totalPlayCount + 1 },
        journal: [
          {
            id: createId('evt'),
            type: 'played' as const,
            creatureId: target.id,
            creatureName: target.name,
            description: `${target.name} bounced around playing a meadow game.`,
            timestamp: now,
            gameDay,
          },
          ...prev.journal,
        ].slice(0, 80),
      };
    });
  }, []);

  const petCreature = useCallback((id: string) => {
    audioService.playPet();
    const now = Date.now();
    setState((prev) => {
      const target = prev.creatures.find((c) => c.id === id);
      if (!target) return prev;
      const gameDay = getGameDay(prev.gameTimeMinutes);
      const draft: GameState = {
        ...prev,
        creatures: prev.creatures.map((c) => (c.id === id ? applyPetAction(c) : c)),
        stats: { ...prev.stats, totalPetCount: prev.stats.totalPetCount + 1 },
        journal: [
          {
            id: createId('evt'),
            type: 'petted' as const,
            creatureId: target.id,
            creatureName: target.name,
            description: `${target.name} leaned into cozy pets.`,
            timestamp: now,
            gameDay,
          },
          ...prev.journal,
        ].slice(0, 80),
      };
      const evalRes = evaluateDiscoveries(draft, now);
      return {
        ...draft,
        discoveries: evalRes.discoveries,
        journal: [...evalRes.newEvents, ...draft.journal].slice(0, 80),
      };
    });
  }, []);

  const renameCreature = useCallback((id: string, name: string) => {
    const check = validateCreatureName(name);
    if (!check.valid) return { ok: false, error: check.error };
    audioService.playClick();
    setState((prev) => ({
      ...prev,
      creatures: prev.creatures.map((c) => (c.id === id ? { ...c, name: check.trimmed } : c)),
    }));
    return { ok: true };
  }, []);

  const toggleFavourite = useCallback((id: string) => {
    audioService.playClick();
    setState((prev) => ({
      ...prev,
      creatures: prev.creatures.map((c) =>
        c.id === id ? { ...c, isFavourite: !c.isFavourite } : c,
      ),
    }));
  }, []);

  const syncCreaturePositions = useCallback(
    (
      updates: Record<
        string,
        {
          x: number;
          z: number;
          rotationY: number;
          state: Creature['behaviorState'];
          activity?: string;
          socialized?: boolean;
        }
      >,
    ) => {
      setState((prev) => {
        let socialIncrement = 0;
        const now = Date.now();
        const gameDay = getGameDay(prev.gameTimeMinutes);
        const socialEvents: GameState['journal'] = [];

        const nextCreatures = prev.creatures.map((c) => {
          const u = updates[c.id];
          if (!u) return c;
          if (u.socialized) {
            socialIncrement += 1;
            if (Math.random() < 0.25) {
              socialEvents.push({
                id: createId('evt'),
                type: 'social',
                creatureId: c.id,
                creatureName: c.name,
                description: u.activity || `${c.name} shared a cozy moment with a friend.`,
                timestamp: now,
                gameDay,
              });
            }
          }
          return {
            ...c,
            position: { x: u.x, z: u.z, rotationY: u.rotationY },
            behaviorState: u.state,
            recentActivity: u.activity || c.recentActivity,
          };
        });

        const nextStats =
          socialIncrement > 0
            ? { ...prev.stats, totalSocialCount: prev.stats.totalSocialCount + socialIncrement }
            : prev.stats;

        const draft: GameState = {
          ...prev,
          creatures: nextCreatures,
          stats: nextStats,
          journal: socialEvents.length > 0 ? [...socialEvents, ...prev.journal].slice(0, 80) : prev.journal,
        };

        if (socialIncrement > 0) {
          const evalRes = evaluateDiscoveries(draft, now);
          return {
            ...draft,
            discoveries: evalRes.discoveries,
            journal: [...evalRes.newEvents, ...draft.journal].slice(0, 80),
          };
        }
        return draft;
      });
    },
    [],
  );

  const pushHabitatObjects = useCallback(
    (nextObjects: HabitatObject[], placedCountDelta = 0, evtDesc?: string) => {
      const now = Date.now();
      setState((prev) => {
        setHistory((h) => ({
          past: [...h.past.slice(-19), prev.habitat.objects],
          future: [],
        }));
        const gameDay = getGameDay(prev.gameTimeMinutes);
        const draft: GameState = {
          ...prev,
          habitat: { ...prev.habitat, objects: nextObjects },
          stats: {
            ...prev.stats,
            objectsPlacedCount: prev.stats.objectsPlacedCount + placedCountDelta,
          },
          journal: evtDesc
            ? [
                {
                  id: createId('evt'),
                  type: 'habitat' as const,
                  description: evtDesc,
                  timestamp: now,
                  gameDay,
                },
                ...prev.journal,
              ].slice(0, 80)
            : prev.journal,
        };
        const evalRes = evaluateDiscoveries(draft, now);
        if (evalRes.newlyUnlockedIds.length > 0) audioService.playDiscovery();
        return {
          ...draft,
          discoveries: evalRes.discoveries,
          journal: [...evalRes.newEvents, ...draft.journal].slice(0, 80),
        };
      });
    },
    [],
  );

  const placeHabitatObject = useCallback(
    (type: HabitatObjectType, x: number, z: number, rotationY: number) => {
      const asset = HABITAT_ASSET_MAP[type];
      const check = checkPlacementValid(x, z, asset.footprintRadius, stateRef.current.habitat.objects);
      if (!check.valid) {
        showToast(check.reason || 'Cannot place object there');
        return { ok: false, reason: check.reason };
      }
      const obj: HabitatObject = {
        id: createId('obj'),
        type,
        x,
        z,
        rotationY,
        scale: 1,
        placedAt: Date.now(),
      };
      audioService.playPlaceObject();
      pushHabitatObjects(
        [...stateRef.current.habitat.objects, obj],
        1,
        `Placed a ${asset.name} in ${stateRef.current.habitat.name}.`,
      );
      return { ok: true, object: obj };
    },
    [pushHabitatObjects, showToast],
  );

  const moveHabitatObject = useCallback(
    (id: string, x: number, z: number) => {
      const obj = stateRef.current.habitat.objects.find((o) => o.id === id);
      if (!obj) return;
      const asset = HABITAT_ASSET_MAP[obj.type];
      const check = checkPlacementValid(x, z, asset.footprintRadius, stateRef.current.habitat.objects, id);
      if (!check.valid) {
        showToast(check.reason || 'Invalid spot');
        return;
      }
      audioService.playPlaceObject();
      pushHabitatObjects(
        stateRef.current.habitat.objects.map((o) => (o.id === id ? { ...o, x, z } : o)),
      );
    },
    [pushHabitatObjects, showToast],
  );

  const rotateHabitatObject = useCallback(
    (id: string, deltaRad: number) => {
      audioService.playClick();
      pushHabitatObjects(
        stateRef.current.habitat.objects.map((o) =>
          o.id === id ? { ...o, rotationY: o.rotationY + deltaRad } : o,
        ),
      );
    },
    [pushHabitatObjects],
  );

  const duplicateHabitatObject = useCallback(
    (id: string) => {
      const src = stateRef.current.habitat.objects.find((o) => o.id === id);
      if (!src) return { ok: false, reason: 'Object not found' };
      const asset = HABITAT_ASSET_MAP[src.type];
      const offset = Math.max(1.0, asset.footprintRadius + 0.5);
      const candidates = [
        [src.x + offset, src.z],
        [src.x - offset, src.z],
        [src.x, src.z + offset],
        [src.x, src.z - offset],
      ];
      for (const [cx, cz] of candidates) {
        const check = checkPlacementValid(cx, cz, asset.footprintRadius, stateRef.current.habitat.objects);
        if (check.valid) {
          return placeHabitatObject(src.type, Number(cx.toFixed(2)), Number(cz.toFixed(2)), src.rotationY);
        }
      }
      showToast('No open space nearby to duplicate.');
      return { ok: false, reason: 'No open space nearby' };
    },
    [placeHabitatObject, showToast],
  );

  const removeHabitatObject = useCallback(
    (id: string) => {
      audioService.playClick();
      pushHabitatObjects(stateRef.current.habitat.objects.filter((o) => o.id !== id));
    },
    [pushHabitatObjects],
  );

  const undoHabitat = useCallback(() => {
    setHistory((h) => {
      if (h.past.length === 0) return h;
      const previous = h.past[h.past.length - 1];
      const nextPast = h.past.slice(0, -1);
      setState((prev) => ({
        ...prev,
        habitat: { ...prev.habitat, objects: previous },
      }));
      audioService.playClick();
      return {
        past: nextPast,
        future: [stateRef.current.habitat.objects, ...h.future],
      };
    });
  }, []);

  const redoHabitat = useCallback(() => {
    setHistory((h) => {
      if (h.future.length === 0) return h;
      const next = h.future[0];
      const nextFuture = h.future.slice(1);
      setState((prev) => ({
        ...prev,
        habitat: { ...prev.habitat, objects: next },
      }));
      audioService.playClick();
      return {
        past: [...h.past, stateRef.current.habitat.objects],
        future: nextFuture,
      };
    });
  }, []);

  const renameHabitat = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      habitat: { ...prev.habitat, name: trimmed.slice(0, 32) },
    }));
  }, []);

  const performBreeding = useCallback(
    (parentAId: string, parentBId: string, offspringName?: string): BreedingResult | null => {
      const parentA = stateRef.current.creatures.find((c) => c.id === parentAId);
      const parentB = stateRef.current.creatures.find((c) => c.id === parentBId);
      if (!parentA || !parentB || parentA.id === parentB.id) return null;
      if (parentA.growthStage !== 'adult' || parentB.growthStage !== 'adult') return null;

      const result = breedOddlings(parentA, parentB, offspringName);
      const now = Date.now();

      setState((prev) => {
        const gameDay = getGameDay(prev.gameTimeMinutes);
        const draft: GameState = {
          ...prev,
          creatures: [...prev.creatures, result.offspring],
          stats: {
            ...prev.stats,
            totalBreedsCount: prev.stats.totalBreedsCount + 1,
            rareMutationsCount:
              prev.stats.rareMutationsCount + (result.hasRareMutation ? 1 : 0),
          },
          journal: [
            {
              id: createId('evt'),
              type: 'born' as const,
              creatureId: result.offspring.id,
              creatureName: result.offspring.name,
              description: `${result.offspring.name} hatched from ${parentA.name} & ${parentB.name}${result.hasRareMutation ? ' with a rare mutation!' : '!'}`,
              timestamp: now,
              gameDay,
            },
            ...prev.journal,
          ].slice(0, 80),
        };
        const evalRes = evaluateDiscoveries(draft, now);
        return {
          ...draft,
          discoveries: evalRes.discoveries,
          journal: [...evalRes.newEvents, ...draft.journal].slice(0, 80),
        };
      });

      audioService.playCreateCelebration();
      return result;
    },
    [],
  );

  const updateSettings = useCallback((partial: Partial<PlayerSettings>) => {
    setState((prev) => {
      const nextSettings: PlayerSettings = {
        ...prev.settings,
        ...partial,
        audio: partial.audio ? { ...prev.settings.audio, ...partial.audio } : prev.settings.audio,
      };
      audioService.applySettings(nextSettings.audio);
      return { ...prev, settings: nextSettings };
    });
  }, []);

  const toggleMute = useCallback(() => {
    audioService.unlock();
    setState((prev) => {
      const nextAudio = { ...prev.settings.audio, muted: !prev.settings.audio.muted };
      audioService.applySettings(nextAudio);
      return { ...prev, settings: { ...prev.settings, audio: nextAudio } };
    });
  }, []);

  const manualSave = useCallback(async () => {
    await saveGameState(stateRef.current);
    setHasExistingSave(true);
    audioService.playPet();
    showToast('Progress saved locally!');
  }, [showToast]);

  const importSaveState = useCallback(
    async (next: GameState) => {
      const imported = { ...next, hasStarted: true };
      setState(imported);
      audioService.applySettings(imported.settings.audio);
      await saveGameState(imported);
      setHasExistingSave(true);
      showToast('Save data imported!');
    },
    [showToast],
  );

  const resetAllData = useCallback(async () => {
    const fresh = await clearSavedGame();
    setState(fresh);
    setHasExistingSave(false);
    setSelectedCreatureId(null);
    setHistory({ past: [], future: [] });
    showToast('Meadow reset to a fresh start.');
  }, [showToast]);

  return (
    <GameContext.Provider
      value={{
        state,
        loaded,
        hasExistingSave,
        selectedCreatureId,
        setSelectedCreatureId,
        focusCreatureId,
        requestFocusCreature,
        resetCamToken,
        requestResetCamera,
        toastMessage,
        showToast,
        startGame,
        completeOnboarding,
        setGameSpeed,
        createCreature,
        feedCreature,
        playWithCreature,
        petCreature,
        renameCreature,
        toggleFavourite,
        syncCreaturePositions,
        placeHabitatObject,
        moveHabitatObject,
        rotateHabitatObject,
        duplicateHabitatObject,
        removeHabitatObject,
        undoHabitat,
        redoHabitat,
        canUndoHabitat: history.past.length > 0,
        canRedoHabitat: history.future.length > 0,
        renameHabitat,
        performBreeding,
        updateSettings,
        toggleMute,
        manualSave,
        importSaveState,
        resetAllData,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
