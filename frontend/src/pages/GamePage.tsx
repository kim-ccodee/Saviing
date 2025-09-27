import GameHeader from '@/features/game/shared/components/GameHeader';
import ElevatorButton from '@/features/game/shared/components/ElevatorButton';
import PetStatusCard from '@/features/game/pet/components/PetStatusCard';
import Room from '@/features/game/room/Room';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePetStore } from '@/features/game/pet/store/usePetStore';
import { useEnterTransitionStore } from '@/features/game/shared/store/useEnterTransitionStore';
import GameBackgroundLayout from '@/features/game/shared/layouts/GameBackgroundLayout';
import { Loader2 } from 'lucide-react';
import { useDecoStore } from '@/features/game/deco/store/useDecoStore';
import type { PlacedItem } from '@/features/game/deco/types/decoTypes';
import { RoomCanvas } from '@/features/game/deco/components/roomCanvas';
import { cn } from '@/lib/utils';
import { useGameEntryQuery } from '@/features/game/entry/query/useGameEntryQuery';
import { useRoomSnapshotQuery } from '@/features/game/room/query/useRoomSnapshotQuery';
import { ROOM_INITIAL_SCALE } from '@/features/game/room/constants';
import type {
  CatWalkBounds,
  PetAnimationState,
  PetMovementState,
} from '@/features/game/pet/types/petTypes';

interface AutoAnimationOption {
  animation: PetAnimationState;
  weight: number;
  minDuration: number;
  maxDuration: number;
  idleCooldown: [number, number];
  playbackRate?: number;
}

const RUN_AUTO_OPTION: AutoAnimationOption = {
  animation: 'run',
  weight: 3,
  minDuration: 1100,
  maxDuration: 1900,
  idleCooldown: [4000, 6000],
  playbackRate: 1.15,
};

const AUTO_ANIMATION_POOL: AutoAnimationOption[] = [
  RUN_AUTO_OPTION,
  {
    animation: 'idle',
    weight: 1,
    minDuration: 1400,
    maxDuration: 2200,
    idleCooldown: [4200, 6200],
  },
  {
    animation: 'idle2',
    weight: 1,
    minDuration: 1600,
    maxDuration: 2600,
    idleCooldown: [4200, 6200],
  },
  {
    animation: 'sitting',
    weight: 0.6,
    minDuration: 1500,
    maxDuration: 2300,
    idleCooldown: [6200, 8200],
  },
  {
    animation: 'sleep',
    weight: 1,
    minDuration: 6000,
    maxDuration: 9000,
    idleCooldown: [4500, 7200],
  },
];

const getRandomInRange = (min: number, max: number) =>
  Math.round(Math.random() * (max - min) + min);

const pickWeightedAutoAnimation = (
  lastAnimation: PetAnimationState | null,
): AutoAnimationOption => {
  if (!AUTO_ANIMATION_POOL.length) {
    return {
      animation: 'idle',
      weight: 1,
      minDuration: 2000,
      maxDuration: 2000,
      idleCooldown: [2000, 2000],
    };
  }

  const totalWeight = AUTO_ANIMATION_POOL.reduce(
    (sum, option) => sum + option.weight,
    0,
  );

  const pick = () => {
    let cursor = Math.random() * totalWeight;
    for (const option of AUTO_ANIMATION_POOL) {
      cursor -= option.weight;
      if (cursor <= 0) {
        return option;
      }
    }
    return AUTO_ANIMATION_POOL[AUTO_ANIMATION_POOL.length - 1];
  };

  let result = pick();
  if (
    lastAnimation &&
    result.animation === lastAnimation &&
    AUTO_ANIMATION_POOL.length > 1
  ) {
    result = pick();
  }

  return result;
};

const clampValue = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const computeVerticalRangeForX = (bounds: CatWalkBounds, x: number) => {
  const verticalPadding =
    bounds.verticalPadding ?? Math.max(bounds.baseY - bounds.minY, 0);
  if (verticalPadding <= 0) {
    return { minY: bounds.baseY, maxY: bounds.baseY };
  }
  const halfRange =
    bounds.horizontalHalfRange > 0
      ? bounds.horizontalHalfRange
      : Math.max((bounds.maxX - bounds.minX) / 2, 1);
  const normalizedDistance = halfRange > 0 ? Math.abs(x - bounds.baseX) / halfRange : 1;
  const ratio = clampValue(1 - normalizedDistance, 0, 1);
  const lift = verticalPadding * ratio;
  const minY = bounds.baseY - lift;
  return {
    minY,
    maxY: bounds.baseY,
  };
};

const chooseRunDestination = (
  bounds: CatWalkBounds,
  current?: PetMovementState,
) => {
  const horizontalRange = bounds.maxX - bounds.minX;

  let targetX = bounds.baseX;
  if (horizontalRange > 4) {
    if (Math.random() < 0.6) {
      targetX = Math.random() < 0.5 ? bounds.minX : bounds.maxX;
    } else {
      targetX = bounds.minX + Math.random() * horizontalRange;
      const previousX = current?.x ?? bounds.baseX;
      if (Math.abs(targetX - previousX) < horizontalRange * 0.25) {
        targetX = targetX < previousX ? bounds.minX : bounds.maxX;
      }
    }
  }

  const { minY, maxY } = computeVerticalRangeForX(bounds, targetX);
  const verticalRange = maxY - minY;

  let targetY = maxY;
  if (verticalRange > 4) {
    if (Math.random() < 0.55) {
      targetY = Math.random() < 0.5 ? minY : maxY;
    } else {
      targetY = minY + Math.random() * verticalRange;
    }
    const previousY = current?.y ?? bounds.baseY;
    if (Math.abs(targetY - previousY) < verticalRange * 0.2) {
      targetY = targetY < previousY ? minY : maxY;
    }
  }

  return { x: targetX, y: targetY };
};

const GamePage = () => {
  // 룸에서 선택된 펫 ID (상태 패널에 표시할 대상)
  const [currentPetId, setCurrentPetId] = useState<number | null>(null);
  const [currentCatKey, setCurrentCatKey] = useState<string | null>(null);
  const behaviorMap = usePetStore(state => state.behaviorMap);
  const movementMap = usePetStore(state => state.movementMap);
  const setBehavior = usePetStore(state => state.setBehavior);
  const resetBehavior = usePetStore(state => state.resetBehavior);
  const setMovement = usePetStore(state => state.setMovement);
  const removeCatState = usePetStore(state => state.removeCatState);
  const isTransitioningToGame = useEnterTransitionStore(
    state => state.isTransitioningToGame,
  );
  const finishTransitionToGame = useEnterTransitionStore(
    state => state.finishTransitionToGame,
  );
  const placedItems = useDecoStore(state => state.placedItems);
  const isHydrated = useDecoStore(state => state.isHydrated);
  const hydrationError = useDecoStore(state => state.hydrationError);
  const roomContext = useDecoStore(state => state.roomContext);
  const loadRoomSnapshot = useDecoStore(state => state.loadRoomSnapshot);
  const setHydrationError = useDecoStore(state => state.setHydrationError);

  const catPlacedItems = useMemo(
    () => placedItems.filter(item => item.itemType === 'PET'),
    [placedItems],
  );

  const catIdMap = useMemo(() => {
    const map = new Map<string, { petId: number; catKey: string }>();
    catPlacedItems.forEach(item => {
      const inventoryId = item.inventoryItemId ?? null;
      const catKey = inventoryId != null ? String(inventoryId) : item.id;
      const petId = inventoryId ?? item.itemId;
      map.set(catKey, { petId, catKey });
    });
    return map;
  }, [catPlacedItems]);

  const catIds = useMemo(
    () =>
      catPlacedItems.map(item => {
        const inventoryId = item.inventoryItemId ?? null;
        return inventoryId != null ? String(inventoryId) : item.id;
      }),
    [catPlacedItems],
  );

  const behaviorMapRef = useRef(behaviorMap);
  useEffect(() => {
    behaviorMapRef.current = behaviorMap;
  }, [behaviorMap]);

  const movementMapRef = useRef(movementMap);
  useEffect(() => {
    movementMapRef.current = movementMap;
  }, [movementMap]);

  const catBoundsRef = useRef<Record<string, CatWalkBounds>>({});
  const timersRef = useRef<
    Record<string, { nextAuto: number | null; revert: number | null }>
  >({});
  const triggerAutoAnimationRef = useRef<(catId: string) => void>(() => {});
  const initializedCatsRef = useRef<Set<string>>(new Set());
  const lastAutoAnimationRef = useRef<Record<string, PetAnimationState>>({});

  const getTimerBag = useCallback(
    (catId: string) => {
      if (!timersRef.current[catId]) {
        timersRef.current[catId] = { nextAuto: null, revert: null };
      }
      return timersRef.current[catId];
    },
    [],
  );

  const clearAutoTimers = useCallback((catId: string) => {
    const bag = timersRef.current[catId];
    if (!bag) {
      return;
    }
    if (bag.nextAuto !== null) {
      window.clearTimeout(bag.nextAuto);
      bag.nextAuto = null;
    }
    if (bag.revert !== null) {
      window.clearTimeout(bag.revert);
      bag.revert = null;
    }
  }, []);

  const scheduleAutoAnimation = useCallback(
    (catId: string, delay: number) => {
      const behavior = behaviorMapRef.current[catId];
      if (behavior && behavior.controller === 'manual') {
        return;
      }
      const bounds = catBoundsRef.current[catId];
      if (!bounds) {
        return;
      }
      const bag = getTimerBag(catId);
      if (bag.nextAuto !== null) {
        window.clearTimeout(bag.nextAuto);
      }
      const safeDelay = delay > 0 ? delay : 16;
      bag.nextAuto = window.setTimeout(() => {
        triggerAutoAnimationRef.current(catId);
      }, safeDelay);
    },
    [getTimerBag],
  );

  const triggerAutoAnimation = useCallback(
    (catId: string) => {
      const bounds = catBoundsRef.current[catId];
      if (!bounds) {
        return;
      }
      const latestBehavior = behaviorMapRef.current[catId];
      if (latestBehavior && latestBehavior.controller === 'manual') {
        return;
      }

      let option = pickWeightedAutoAnimation(
        lastAutoAnimationRef.current[catId] ?? null,
      );
      if (option.animation !== 'run') {
        option = RUN_AUTO_OPTION;
      }
      lastAutoAnimationRef.current[catId] = option.animation;

      setBehavior(catId, {
        currentAnimation: option.animation,
        controller: 'auto',
        animationKey: performance.now(),
        isPlaying: true,
        frameIndexOverride: null,
        playbackRate: option.playbackRate ?? 1,
        startFrame: undefined,
      });

      const bag = getTimerBag(catId);
      if (bag.revert !== null) {
        window.clearTimeout(bag.revert);
      }

      const movement = movementMapRef.current[catId];
      const destination = chooseRunDestination(bounds, movement);
      const targetX = clampValue(destination.x, bounds.minX, bounds.maxX);
      const targetVerticalRange = computeVerticalRangeForX(bounds, targetX);
      const targetY = clampValue(
        destination.y,
        targetVerticalRange.minY,
        targetVerticalRange.maxY,
      );
      const previousX = clampValue(
        movement?.x ?? bounds.baseX,
        bounds.minX,
        bounds.maxX,
      );
      const previousVerticalRange = computeVerticalRangeForX(bounds, previousX);
      const previousY = clampValue(
        movement?.y ?? bounds.baseY,
        previousVerticalRange.minY,
        previousVerticalRange.maxY,
      );
      const distance = Math.hypot(targetX - previousX, targetY - previousY);
      const runDuration = Math.max(Math.round(distance * 7), 420);

      const holdDuration = Math.max(
        getRandomInRange(option.minDuration, option.maxDuration),
        runDuration,
      );

      setMovement(catId, {
        x: targetX,
        y: targetY,
        direction: targetX < previousX ? 'left' : 'right',
        isMoving: true,
        transitionDuration: holdDuration,
      });

      bag.revert = window.setTimeout(() => {
        const currentBehavior = behaviorMapRef.current[catId];
        if (!currentBehavior || currentBehavior.controller !== 'manual') {
          setBehavior(catId, {
            currentAnimation: 'idle',
            controller: 'auto',
            animationKey: performance.now(),
            isPlaying: true,
            frameIndexOverride: null,
            playbackRate: 1,
            startFrame: undefined,
          });
        }
        if (option.animation === 'run') {
          setMovement(catId, {
            isMoving: false,
            transitionDuration: 240,
          });
        }
        const cooldown = Math.max(
          getRandomInRange(option.idleCooldown[0], option.idleCooldown[1]),
          16,
        );
        scheduleAutoAnimation(catId, cooldown);
      }, holdDuration);
    },
    [getTimerBag, scheduleAutoAnimation, setBehavior, setMovement],
  );

  useEffect(() => {
    triggerAutoAnimationRef.current = triggerAutoAnimation;
  }, [triggerAutoAnimation]);

  const handleCatBoundsChange = useCallback(
    (catId: string, bounds: CatWalkBounds) => {
      catBoundsRef.current[catId] = bounds;

      const movement = movementMapRef.current[catId];
      const nextMovement: Partial<PetMovementState> = {
        x: clampValue(movement?.x ?? bounds.baseX, bounds.minX, bounds.maxX),
      };
      const verticalRange = computeVerticalRangeForX(
        bounds,
        nextMovement.x ?? bounds.baseX,
      );
      nextMovement.y = clampValue(
        movement?.y ?? bounds.baseY,
        verticalRange.minY,
        verticalRange.maxY,
      );
      if (!movement) {
        nextMovement.direction = 'right';
        nextMovement.isMoving = false;
        nextMovement.transitionDuration = 0;
      }
      setMovement(catId, nextMovement);

      if (!initializedCatsRef.current.has(catId)) {
        initializedCatsRef.current.add(catId);
        resetBehavior(catId);
        lastAutoAnimationRef.current[catId] = 'idle';
        const initialDelay = getRandomInRange(4000, 6000);
        scheduleAutoAnimation(catId, initialDelay);
      }
    },
    [resetBehavior, scheduleAutoAnimation, setMovement],
  );

  const handleCatAreaClick = useCallback(
    ({ catId }: { catId: string; clientX: number; clientY: number }) => {
      const mapping = catIdMap.get(catId);
      if (!mapping) {
        return;
      }
      setCurrentPetId(mapping.petId);
      setCurrentCatKey(mapping.catKey);
      setIsPopoverOpen(true);
    },
    [catIdMap],
  );

  useEffect(() => {
    const activeSet = new Set(catIds);
    Object.keys(catBoundsRef.current).forEach(catId => {
      if (!activeSet.has(catId)) {
        clearAutoTimers(catId);
        initializedCatsRef.current.delete(catId);
        delete catBoundsRef.current[catId];
        delete lastAutoAnimationRef.current[catId];
        delete timersRef.current[catId];
        removeCatState(catId);
      }
    });
  }, [catIds, clearAutoTimers, removeCatState]);

  const clearAllTimers = useCallback(() => {
    Object.keys(timersRef.current).forEach(catId => {
      clearAutoTimers(catId);
    });
  }, [clearAutoTimers]);

  useEffect(() => clearAllTimers, [clearAllTimers]);

  useEffect(() => {
    if (!isHydrated || isTransitioningToGame) {
      catIds.forEach(catId => clearAutoTimers(catId));
      return;
    }
    catIds.forEach(catId => {
      if (!initializedCatsRef.current.has(catId)) {
        return;
      }
      const bag = timersRef.current[catId];
      if (!bag || (bag.nextAuto === null && bag.revert === null)) {
        const delay = getRandomInRange(4000, 6000);
        scheduleAutoAnimation(catId, delay);
      }
    });
  }, [
    catIds,
    clearAutoTimers,
    isHydrated,
    isTransitioningToGame,
    scheduleAutoAnimation,
  ]);

  useEffect(() => {
    catIds.forEach(catId => {
      const behavior = behaviorMap[catId];
      if (!behavior) {
        return;
      }
      if (behavior.controller === 'manual') {
        clearAutoTimers(catId);
        setMovement(catId, {
          isMoving: false,
          transitionDuration: 180,
        });
      }
    });
  }, [behaviorMap, catIds, clearAutoTimers, setMovement]);

  useEffect(() => {
    if (!isTransitioningToGame) {
      return;
    }
    catIds.forEach(catId => {
      clearAutoTimers(catId);
      initializedCatsRef.current.delete(catId);
    });
    finishTransitionToGame();
  }, [catIds, clearAutoTimers, finishTransitionToGame, isTransitioningToGame]);

  const handleAnimationComplete = useCallback(
    (catId: string, animation: PetAnimationState) => {
      if (animation === 'sitting' || animation === 'jump') {
        lastAutoAnimationRef.current[catId] = 'idle';
        setBehavior(catId, {
          currentAnimation: 'idle',
          controller: 'auto',
          animationKey: performance.now(),
          isPlaying: true,
          frameIndexOverride: null,
          playbackRate: 1,
          startFrame: undefined,
        });
        setMovement(catId, {
          isMoving: false,
          transitionDuration: 180,
        });
        const cooldown = getRandomInRange(4000, 6000);
        scheduleAutoAnimation(catId, cooldown);
      }
    },
    [scheduleAutoAnimation, setBehavior, setMovement],
  );


  const shouldHydrate = !isHydrated;
  const { data: gameEntry } = useGameEntryQuery({
    enabled: shouldHydrate && !roomContext,
  });

  const snapshotRoomId = roomContext?.roomId ?? gameEntry?.roomId;
  const snapshotCharacterId =
    roomContext?.characterId ?? gameEntry?.characterId;
  const shouldFetchSnapshot =
    shouldHydrate &&
    typeof snapshotRoomId === 'number' &&
    typeof snapshotCharacterId === 'number';

  const snapshotQuery = useRoomSnapshotQuery(
    shouldFetchSnapshot ? (snapshotRoomId as number) : undefined,
    shouldFetchSnapshot ? (snapshotCharacterId as number) : undefined,
    {
      enabled: shouldFetchSnapshot,
    },
  );

  useEffect(() => {
    if (!snapshotQuery.isFetching) {
      return;
    }
    setHydrationError(null);
  }, [setHydrationError, snapshotQuery.isFetching]);

  useEffect(() => {
    if (!snapshotQuery.data) {
      return;
    }
    loadRoomSnapshot(snapshotQuery.data);
  }, [loadRoomSnapshot, snapshotQuery.data]);

  useEffect(() => {
    if (!snapshotQuery.error) {
      return;
    }
    setHydrationError(snapshotQuery.error);
  }, [setHydrationError, snapshotQuery.error]);

  useEffect(() => {
    if (!shouldHydrate || roomContext) {
      return;
    }
    if (
      gameEntry &&
      (typeof snapshotRoomId !== 'number' ||
        typeof snapshotCharacterId !== 'number')
    ) {
      setHydrationError(new Error('방 또는 캐릭터 정보를 불러올 수 없습니다.'));
    }
  }, [
    gameEntry,
    roomContext,
    setHydrationError,
    shouldHydrate,
    snapshotCharacterId,
    snapshotRoomId,
  ]);

  const isInitialLoading = !isHydrated;
  const dataError = hydrationError ?? undefined;
  const effectiveCatKey =
    currentCatKey ?? (currentPetId !== null ? String(currentPetId) : '');

  useEffect(() => {
    if (!isHydrated) {
      setCurrentPetId(null);
      setCurrentCatKey(null);
      return;
    }

    if (!catPlacedItems.length) {
      setCurrentPetId(null);
      setCurrentCatKey(null);
      return;
    }

    const candidates = catPlacedItems.map(item => {
      const inventoryId = item.inventoryItemId ?? null;
      return {
        petId: inventoryId ?? item.itemId,
        catKey: inventoryId != null ? String(inventoryId) : item.id,
      };
    });

    const hasCurrentSelection =
      currentPetId !== null &&
      currentCatKey !== null &&
      candidates.some(
        candidate =>
          candidate.petId === currentPetId &&
          candidate.catKey === currentCatKey,
      );

    if (hasCurrentSelection) {
      return;
    }

    const [first] = candidates;
    setCurrentPetId(first.petId);
    setCurrentCatKey(first.catKey);
  }, [catPlacedItems, currentCatKey, currentPetId, isHydrated]);
  // Popover 상태 관리
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const roomContainerRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [roomOffset, setRoomOffset] = useState(0);
  const [sheetWidth, setSheetWidth] = useState<number | null>(null);

  const initialScaleBoostRef = useRef(false);
  if (isTransitioningToGame && !initialScaleBoostRef.current) {
    initialScaleBoostRef.current = true;
  }
  const initialRoomTransform = initialScaleBoostRef.current
    ? { scale: ROOM_INITIAL_SCALE }
    : undefined;

  useEffect(() => {
    if (!isPopoverOpen) {
      setRoomOffset(0);
      setSheetWidth(null);
      return undefined;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsPopoverOpen(false);
      }
    };
    const handlePointerDown = (event: PointerEvent) => {
      const sheetEl = sheetRef.current;
      if (!sheetEl) {
        return;
      }
      if (!sheetEl.contains(event.target as Node)) {
        setIsPopoverOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [isPopoverOpen]);

  useEffect(() => {
    if (!isPopoverOpen) {
      setRoomOffset(0);
      setSheetWidth(null);
      return undefined;
    }

    // 펫 정보 시트가 열렸을 때 룸이 가려지지 않도록 적당히 위로 이동시키는 로직
    const updateOffset = () => {
      const roomEl = roomContainerRef.current;
      const sheetEl = sheetRef.current;
      if (!roomEl || !sheetEl) {
        setRoomOffset(0);
        return;
      }

      const roomRect = roomEl.getBoundingClientRect();
      const sheetRect = sheetEl.getBoundingClientRect();
      const viewportHeight = window.innerHeight;

      const gapBelowRoom = viewportHeight - roomRect.bottom;
      const margin = 24;
      const neededGap = sheetRect.height + margin - gapBelowRoom;
      if (neededGap <= 0) {
        setRoomOffset(0);
        return;
      }

      const maxLift = Math.max(roomRect.top, 0);
      const lift = Math.min(neededGap, maxLift);
      setRoomOffset(lift > 0 ? lift : 0);
    };

    const handleResize = () => {
      requestAnimationFrame(updateOffset);
    };

    const frame = requestAnimationFrame(updateOffset);

    const sheetEl = sheetRef.current;
    const resizeObserver = sheetEl
      ? new ResizeObserver(() => {
          requestAnimationFrame(updateOffset);
        })
      : null;

    if (sheetEl && resizeObserver) {
      resizeObserver.observe(sheetEl);
    }

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frame);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      window.removeEventListener('resize', handleResize);
    };
  }, [isPopoverOpen]);

  useEffect(() => {
    if (!isPopoverOpen) {
      return undefined;
    }

    // 팝오버 폭을 룸 그리드와 동일하게 맞춘다.
    const measure = () => {
      const container = roomContainerRef.current;
      if (container) {
        setSheetWidth(container.getBoundingClientRect().width);
      } else {
        setSheetWidth(null);
      }
    };

    measure();
    window.addEventListener('resize', measure);

    return () => {
      window.removeEventListener('resize', measure);
    };
  }, [isPopoverOpen]);

  // 룸에서 펫 타일을 클릭하면 해당 펫을 정보 카드에 표시한다.
  const handlePlacedItemClick = useCallback(
    ({ item }: { item: PlacedItem; clientX: number; clientY: number }) => {
      if (item.itemType !== 'PET') {
        return;
      }
      const inventoryId = item.inventoryItemId ?? null;
      const nextPetId = inventoryId ?? item.itemId;
      const nextCatKey = inventoryId != null ? String(inventoryId) : item.id;
      setCurrentPetId(nextPetId);
      setCurrentCatKey(nextCatKey);
      setIsPopoverOpen(true);
    },
    [setCurrentCatKey, setCurrentPetId, setIsPopoverOpen],
  );

  if (isInitialLoading) {
    return (
      <GameBackgroundLayout className="game relative touch-none overflow-hidden font-galmuri">
        <div className="flex h-full items-center justify-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="text-sm text-muted-foreground">불러오는 중...</span>
        </div>
      </GameBackgroundLayout>
    );
  }

  if (dataError) {
    return (
      <GameBackgroundLayout className="game relative touch-none overflow-hidden font-galmuri">
        <div className="flex h-full items-center justify-center">
          <span className="text-sm text-red-500">
            게임 데이터를 불러올 수 없습니다
            {dataError ? `: ${dataError.message}` : ''}
          </span>
        </div>
      </GameBackgroundLayout>
    );
  }

  return (
    <GameBackgroundLayout className="game relative touch-none overflow-hidden font-galmuri">
      <div className="relative flex h-full flex-col">
        <div className="relative z-10">
          <GameHeader />
        </div>

        <div
          ref={roomContainerRef}
          className="relative flex w-full flex-1 items-center justify-center transition-transform duration-300"
        >
          <div
            className="relative flex w-full items-center justify-center transition-transform duration-300"
            style={
              roomOffset
                ? { transform: `translateY(-${roomOffset}px)` }
                : undefined
            }
          >
            <div className="relative flex w-full justify-center">
              {/* 룸 캔버스를 읽기 전용으로 실행하고, 펫 클릭 이벤트와 애니메이션 상태를 연동한다. */}
              <Room
                mode="readonly"
                placementArea={null}
                initialTransform={initialRoomTransform}
              >
                {context => (
                  <RoomCanvas
                    context={context}
                    allowItemPickup={false}
                    showActions={false}
                    allowDelete={false}
                    onPlacedItemClick={handlePlacedItemClick}
                    catAnimationMap={behaviorMap}
                    catMovementMap={movementMap}
                    onCatAnimationComplete={handleAnimationComplete}
                    onCatBoundsChange={handleCatBoundsChange}
                    onCatAreaClick={handleCatAreaClick}
                  />
                )}
              </Room>
            </div>
          </div>
        </div>

        <div className="absolute right-0 bottom-0 z-10 pr-3 pb-5">
          <ElevatorButton />
        </div>
      </div>

      {/* 선택된 펫의 상태 정보를 화면 하단 팝오버로 표시 */}
      <div
        className="pointer-events-none fixed bottom-[env(safe-area-inset-bottom,0)] z-40 px-4 pb-6"
        style={{
          left: '50%',
          transform: 'translateX(-50%)',
          width: sheetWidth !== null ? `${sheetWidth}px` : undefined,
        }}
      >
        <div
          className={cn(
            'max-w-[min(calc(100vw - env(safe-area-inset-left,0) - env(safe-area-inset-right,0)),80rem)] mx-auto w-full transition-all duration-300 ease-out',
            isPopoverOpen
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none translate-y-6 opacity-0',
          )}
        >
          <div
            ref={sheetRef}
            className="overflow-hidden rounded-2xl border border-black/10 bg-white/95 shadow-lg backdrop-blur-sm"
          >
            {currentPetId !== null ? (
              <PetStatusCard petId={currentPetId} catKey={effectiveCatKey} />
            ) : (
              <div className="flex h-60 items-center justify-center p-4 text-sm text-muted-foreground">
                표시할 펫이 없습니다.
              </div>
            )}
          </div>
        </div>
      </div>
    </GameBackgroundLayout>
  );
};

export default GamePage;
