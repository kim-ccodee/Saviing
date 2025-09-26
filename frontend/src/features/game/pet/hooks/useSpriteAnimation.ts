import { useCallback, useEffect, useState } from 'react';
import { CAT_ANIMATIONS, type CatAnimationType } from '@/features/game/pet/data/catAnimations';

const spriteSizeCache = new Map<string, { width: number; height: number }>();

const useSpriteAnimationCache = () => spriteSizeCache;

const clampFrameIndex = (frame: number, frameCount: number) => {
  if (!Number.isFinite(frame)) {
    return 0;
  }

  const floored = Math.floor(frame);
  const maxIndex = Math.max(frameCount - 1, 0);

  if (floored < 0) {
    return 0;
  }

  if (floored > maxIndex) {
    return maxIndex;
  }

  return floored;
};

/**
 * 스프라이트 애니메이션 훅의 props 타입
 */
interface UseSpriteAnimationProps {
  /** 스프라이트 이미지 파일의 경로 */
  spritePath: string;
  /** 현재 재생할 애니메이션 타입 */
  currentAnimation: CatAnimationType;
  /** 애니메이션 완료 시 호출되는 콜백 함수 */
  onAnimationComplete?: (animation: CatAnimationType) => void;
  /** 외부 상태로 애니메이션 재생 여부를 제어 */
  isPlaying?: boolean;
  /** 프레임을 직접 지정해 렌더링 (값이 주어지면 내부 타이머는 정지) */
  frameIndexOverride?: number | null;
  /** 애니메이션 속도 배율 (1이 기본, 2는 2배 빠르게) */
  playbackRate?: number;
  /** 동일한 애니메이션을 다시 시작하고 싶을 때 사용할 외부 키 */
  animationKey?: string | number;
  /** 프레임 변경 시 호출되는 콜백 (외부 상태 동기화용) */
  onFrameChange?: (frame: number) => void;
  /** 애니메이션 시작 시 적용할 초기 프레임 */
  startFrame?: number;
}

/**
 * 스프라이트 시트를 사용한 프레임 기반 애니메이션을 관리하는 커스텀 훅
 *
 * 이미지 로드, 프레임 계산, 애니메이션 타이머, 프레임 전환을 자동으로 처리합니다.
 * 각 애니메이션의 설정(프레임 수, 지속 시간, 반복 여부)에 따라 동작합니다.
 *
 * @param props - 스프라이트 애니메이션 설정
 * @param props.spritePath - 스프라이트 이미지 파일 경로
 * @param props.currentAnimation - 현재 애니메이션 타입
 * @param props.onAnimationComplete - 애니메이션 완료 콜백
 * @returns 현재 프레임, 프레임 크기, 로드 상태 정보
 */
export const useSpriteAnimation = ({
  spritePath,
  currentAnimation,
  onAnimationComplete,
  isPlaying = true,
  frameIndexOverride,
  playbackRate = 1,
  animationKey,
  onFrameChange,
  startFrame,
}: UseSpriteAnimationProps) => {
  const staticCache = useSpriteAnimationCache();
  const [activeAnimation, setActiveAnimation] = useState(currentAnimation);
  const activeConfig = CAT_ANIMATIONS[activeAnimation];
  const targetConfig = CAT_ANIMATIONS[currentAnimation];
  const [resolvedSpritePath, setResolvedSpritePath] = useState(spritePath);
  const initialFrame = clampFrameIndex(
    typeof startFrame === 'number' ? startFrame : 0,
    targetConfig.frames,
  );

  const [currentFrame, setCurrentFrame] = useState(initialFrame);
  const [frameWidth, setFrameWidth] = useState(0);
  const [frameHeight, setFrameHeight] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [animationCompleted, setAnimationCompleted] =
    useState<CatAnimationType | null>(null);

  const effectiveAnimationKey = animationKey ?? activeAnimation;
  const normalizedPlaybackRate = Number.isFinite(playbackRate)
    ? Math.max(playbackRate, 0)
    : 1;
  const effectivePlaybackRate = normalizedPlaybackRate > 0 ? normalizedPlaybackRate : 0;
  const hasFrameOverride =
    typeof frameIndexOverride === 'number' && Number.isFinite(frameIndexOverride);
  const normalizedFrameOverride = hasFrameOverride
    ? clampFrameIndex(frameIndexOverride as number, activeConfig.frames)
    : null;

  const restart = useCallback(() => {
    const start = clampFrameIndex(
      typeof startFrame === 'number' ? startFrame : 0,
      activeConfig.frames,
    );
    setCurrentFrame(start);
    setAnimationCompleted(null);
  }, [activeConfig.frames, startFrame]);

  const setFrame = useCallback(
    (frame: number) => {
      setCurrentFrame(clampFrameIndex(frame, activeConfig.frames));
    },
    [activeConfig.frames],
  );

  // 이미지 크기 계산 및 전환 시점 제어
  useEffect(() => {
    let mounted = true;
    const cached = staticCache.get(spritePath);

    const applyDimensions = (width: number, height: number) => {
      if (!mounted) {
        return;
      }
      const frames = Math.max(targetConfig.frames, 1);
      staticCache.set(spritePath, { width, height });
      setFrameWidth(width / frames);
      setFrameHeight(height);
      setIsLoaded(true);
      setResolvedSpritePath(spritePath);
      setActiveAnimation(currentAnimation);
    };

    if (cached) {
      applyDimensions(cached.width, cached.height);
      return () => {
        mounted = false;
      };
    }

    const img = new Image();
    img.decoding = 'async';
    img.src = spritePath;

    const finalize = () => {
      if (!mounted) {
        return;
      }
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        applyDimensions(img.naturalWidth, img.naturalHeight);
      }
    };

    if (img.complete && img.naturalWidth > 0) {
      finalize();
      return () => {
        mounted = false;
      };
    }

    img.onload = finalize;
    img.onerror = () => {
      if (!mounted) {
        return;
      }
      setIsLoaded(false);
    };

    return () => {
      mounted = false;
      img.onload = null;
      img.onerror = null;
    };
  }, [
    spritePath,
    currentAnimation,
    staticCache,
    targetConfig.frames,
  ]);

  // 애니메이션 변경 시 초기화
  useEffect(() => {
    restart();
  }, [restart, effectiveAnimationKey]);

  // 프레임 오버라이드가 주어지면 해당 프레임으로 이동
  useEffect(() => {
    if (normalizedFrameOverride === null) {
      return;
    }
    setCurrentFrame(normalizedFrameOverride);
  }, [normalizedFrameOverride]);

  // 프레임 타이머
  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    if (!isPlaying) {
      return;
    }

    if (normalizedFrameOverride !== null) {
      return;
    }

    if (effectivePlaybackRate <= 0) {
      return;
    }

    const frameDuration = Math.max(activeConfig.duration / effectivePlaybackRate, 16);
    const interval = window.setInterval(() => {
      setCurrentFrame(prev => {
        const next = prev + 1;
        if (next >= activeConfig.frames) {
          if (activeConfig.loop) {
            return 0;
          } else {
            // 렌더링 중 상태 변경을 피하기 위해 완료 상태만 설정
            setAnimationCompleted(activeAnimation);
            return prev;
          }
        }
        return next;
      });
    }, frameDuration);

    return () => window.clearInterval(interval);
  }, [
    isLoaded,
    isPlaying,
    normalizedFrameOverride,
    effectivePlaybackRate,
    activeConfig,
    activeAnimation,
  ]);

  // 애니메이션 완료 처리 (렌더링 사이클과 분리)
  useEffect(() => {
    if (animationCompleted) {
      onAnimationComplete?.(animationCompleted);
      setAnimationCompleted(null); // 완료 상태 초기화
    }
  }, [animationCompleted, onAnimationComplete]);

  // 외부에서 프레임을 추적할 수 있도록 콜백 제공
  useEffect(() => {
    if (onFrameChange) {
      onFrameChange(currentFrame);
    }
  }, [currentFrame, onFrameChange]);

  return {
    currentFrame,
    frameWidth,
    frameHeight,
    frameCount: activeConfig.frames,
    isLoaded,
    setFrame,
    restart,
    isPlaying: normalizedFrameOverride !== null ? false : isPlaying,
    resolvedSpritePath,
    activeAnimation,
  };
};
