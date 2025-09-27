import { create } from 'zustand';
import type {
  PetInventory,
  PetBehaviorState,
  PetMovementState,
} from '@/features/game/pet/types/petTypes';

/**
 * 펫 관련 상태를 관리하는 Zustand 스토어 인터페이스
 *
 * 펫에게 주는 사료과 장난감의 개수, 펫의 행동 상태를 추적하고,
 * 서버 기반 인벤토리 동기화를 제공합니다.
 */
interface PetStoreState {
  /** 현재 인벤토리 상태 (사료, 장난감 개수) */
  inventory: PetInventory;
  /** 고양이별 행동 상태 */
  behaviorMap: Record<string, PetBehaviorState>;
  /** 고양이별 이동 상태 */
  movementMap: Record<string, PetMovementState>;
  /** 인벤토리 전체를 설정하는 액션 */
  setInventory: (inventory: PetInventory) => void;
  /** 특정 고양이의 행동 상태를 설정하는 액션 */
  setBehavior: (catId: string, behavior: Partial<PetBehaviorState>) => void;
  /** 특정 고양이의 행동 상태를 초기화하는 액션 */
  resetBehavior: (catId: string) => void;
  /** 특정 고양이의 행동 상태를 제거하는 액션 */
  removeBehavior: (catId: string) => void;
  /** 특정 고양이의 이동 상태를 설정하는 액션 */
  setMovement: (catId: string, movement: Partial<PetMovementState>) => void;
  /** 특정 고양이의 이동 상태를 초기화하는 액션 */
  resetMovement: (catId: string) => void;
  /** 특정 고양이의 이동 상태를 제거하는 액션 */
  removeMovement: (catId: string) => void;
  /** 고양이 행동/이동 상태를 모두 제거하는 액션 */
  removeCatState: (catId: string) => void;
}

const INITIAL_BEHAVIOR_STATE: PetBehaviorState = {
  currentAnimation: 'idle',
  isPlaying: true,
  animationKey: 0,
  frameIndexOverride: null,
  playbackRate: 1,
  controller: 'auto',
};

const INITIAL_MOVEMENT_STATE: PetMovementState = {
  x: 0,
  y: 0,
  isMoving: false,
  direction: 'right',
  transitionDuration: 0,
};

const mergeBehaviorState = (
  prev: PetBehaviorState,
  next: Partial<PetBehaviorState>,
): PetBehaviorState => ({
  currentAnimation: next.currentAnimation ?? prev.currentAnimation,
  isPlaying: next.isPlaying ?? prev.isPlaying,
  animationKey:
    'animationKey' in next && typeof next.animationKey === 'number'
      ? next.animationKey
      : prev.animationKey,
  frameIndexOverride:
    'frameIndexOverride' in next ? next.frameIndexOverride ?? null : prev.frameIndexOverride,
  playbackRate:
    'playbackRate' in next && typeof next.playbackRate === 'number'
      ? next.playbackRate
      : prev.playbackRate,
  startFrame: 'startFrame' in next ? next.startFrame : prev.startFrame,
  controller: next.controller ?? prev.controller,
});

const mergeMovementState = (
  prev: PetMovementState,
  next: Partial<PetMovementState>,
): PetMovementState => ({
  x: 'x' in next && typeof next.x === 'number' ? next.x : prev.x,
  y: 'y' in next && typeof next.y === 'number' ? next.y : prev.y,
  isMoving:
    'isMoving' in next && typeof next.isMoving === 'boolean'
      ? next.isMoving
      : prev.isMoving,
  direction: next.direction ?? prev.direction,
  transitionDuration:
    'transitionDuration' in next && typeof next.transitionDuration === 'number'
      ? next.transitionDuration
      : prev.transitionDuration,
});

/**
 * 펫 관련 상태를 전역 상태로 관리하는 Zustand 스토어
 *
 * 펫에게 주는 사료과 장난감의 수량, 펫의 행동 상태를 관리하고,
 * 서버 기반 인벤토리 동기화를 제공합니다.
 */
export const usePetStore = create<PetStoreState>(set => ({
  // TODO: 사용자 데이터로 변경 필요
  inventory: { feed: 3, toy: 2 },

  behaviorMap: {},
  movementMap: {},

  // 인벤토리 전체 설정 (서버 응답 기반)
  setInventory: (inventory: PetInventory) =>
    set(() => ({
      inventory,
    })),

  setBehavior: (catId, behavior) =>
    set(state => {
      const prev = state.behaviorMap[catId] ?? INITIAL_BEHAVIOR_STATE;
      return {
        behaviorMap: {
          ...state.behaviorMap,
          [catId]: mergeBehaviorState(prev, behavior),
        },
      };
    }),

  resetBehavior: catId =>
    set(state => ({
      behaviorMap: {
        ...state.behaviorMap,
        [catId]: { ...INITIAL_BEHAVIOR_STATE },
      },
    })),

  removeBehavior: catId =>
    set(state => {
      if (!(catId in state.behaviorMap)) {
        return {};
      }
      const { [catId]: _removed, ...rest } = state.behaviorMap;
      return { behaviorMap: rest };
    }),

  setMovement: (catId, movement) =>
    set(state => {
      const prev = state.movementMap[catId] ?? INITIAL_MOVEMENT_STATE;
      return {
        movementMap: {
          ...state.movementMap,
          [catId]: mergeMovementState(prev, movement),
        },
      };
    }),

  resetMovement: catId =>
    set(state => ({
      movementMap: {
        ...state.movementMap,
        [catId]: { ...INITIAL_MOVEMENT_STATE },
      },
    })),

  removeMovement: catId =>
    set(state => {
      if (!(catId in state.movementMap)) {
        return {};
      }
      const { [catId]: _removed, ...rest } = state.movementMap;
      return { movementMap: rest };
    }),

  removeCatState: catId =>
    set(state => {
      const hasBehavior = catId in state.behaviorMap;
      const hasMovement = catId in state.movementMap;
      if (!hasBehavior && !hasMovement) {
        return {};
      }
      const { [catId]: _behavior, ...restBehaviors } = state.behaviorMap;
      const { [catId]: _movement, ...restMovements } = state.movementMap;
      return {
        behaviorMap: restBehaviors,
        movementMap: restMovements,
      };
    }),
}));
