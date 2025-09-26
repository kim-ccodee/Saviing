import { create } from 'zustand';
import type {
  PetInventory,
  PetBehaviorState,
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
  /** 펫의 행동 상태 */
  behavior: PetBehaviorState;
  /** 인벤토리 전체를 설정하는 액션 */
  setInventory: (inventory: PetInventory) => void;
  /** 펫의 행동 상태를 설정하는 액션 */
  setBehavior: (behavior: Partial<PetBehaviorState>) => void;
  /** 행동 상태를 초기화하는 액션 */
  resetBehavior: () => void;
}

const INITIAL_BEHAVIOR_STATE: PetBehaviorState = {
  currentAnimation: 'idle',
  isPlaying: true,
  animationKey: 0,
  frameIndexOverride: null,
  playbackRate: 1,
  controller: 'auto',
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

/**
 * 펫 관련 상태를 전역 상태로 관리하는 Zustand 스토어
 *
 * 펫에게 주는 사료과 장난감의 수량, 펫의 행동 상태를 관리하고,
 * 서버 기반 인벤토리 동기화를 제공합니다.
 */
export const usePetStore = create<PetStoreState>(set => ({
  // TODO: 사용자 데이터로 변경 필요
  inventory: { feed: 3, toy: 2 },

  // 펫의 초기 행동 상태
  behavior: { ...INITIAL_BEHAVIOR_STATE },

  // 인벤토리 전체 설정 (서버 응답 기반)
  setInventory: (inventory: PetInventory) =>
    set(() => ({
      inventory,
    })),

  // 펫의 행동 상태 설정
  setBehavior: (behavior: Partial<PetBehaviorState>) =>
    set(state => ({
      behavior: mergeBehaviorState(state.behavior, behavior),
    })),

  resetBehavior: () =>
    set(() => ({
      behavior: { ...INITIAL_BEHAVIOR_STATE },
    })),
}));
