import type { RefObject } from 'react';
import { useEffect, useRef, useState } from 'react';

interface UseGesturesProps {
  containerRef: RefObject<HTMLElement | null>;
  targetRef: RefObject<HTMLElement | null>;
  minScale?: number;
  maxScale?: number;
  /** Enable/disable panning (useful when moving/deleting items) */
  panEnabled?: boolean;
  /** Enable/disable zoom via wheel/pinch */
  zoomEnabled?: boolean;
}

export const useGestures = ({
  containerRef,
  targetRef,
  minScale = 1,
  maxScale = 4,
  panEnabled = true,
  zoomEnabled = true,
}: UseGesturesProps) => {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const initialScaleRef = useRef(1);
  const initialPinchDistanceRef = useRef(0);

  const getBoundedPosition = (
    pos: { x: number; y: number },
    currentScale: number,
  ) => {
    if (!containerRef.current || !targetRef.current) return pos;

    const maxPanX = Math.max(
      0,
      (targetRef.current.offsetWidth * currentScale - containerRef.current.clientWidth) / 2,
    );
    const maxPanY = Math.max(
      0,
      (targetRef.current.offsetHeight * currentScale - containerRef.current.clientHeight) / 2,
    );

    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, pos.x)),
      y: Math.max(-maxPanY, Math.min(maxPanY, pos.y)),
    };
  };

  const handleWheel = (e: React.WheelEvent<HTMLElement>) => {
    if (!zoomEnabled) return;
    e.preventDefault();
    const newScale = scale - e.deltaY * 0.001;
    const clampedScale = Math.min(Math.max(minScale, newScale), maxScale);
    if (clampedScale === scale) return;
    const newPosition = getBoundedPosition(position, clampedScale);
    setScale(clampedScale);
    setPosition(newPosition);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (target && target.closest('[data-deco-interactive="true"]')) return;
    if (panEnabled && scale > minScale) {
      isPanningRef.current = true;
      panStartRef.current = {
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      };
      if (containerRef.current) containerRef.current.style.cursor = 'grabbing';
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (isPanningRef.current) {
      const newPos = {
        x: e.clientX - panStartRef.current.x,
        y: e.clientY - panStartRef.current.y,
      };
      setPosition(getBoundedPosition(newPos, scale));
    }
  };

  const handleMouseUpOrLeave = () => {
    isPanningRef.current = false;
    if (containerRef.current) containerRef.current.style.cursor = 'grab';
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (e.touches.length === 2) {
      if (!zoomEnabled) return;
      e.preventDefault();
      isPanningRef.current = false;
      initialPinchDistanceRef.current = getDistance(e.touches);
      initialScaleRef.current = scale;
    } else if (e.touches.length === 1 && panEnabled && scale > minScale) {
      const interactiveTarget = (e.target as HTMLElement | null)?.closest(
        '[data-deco-interactive="true"]',
      );
      if (interactiveTarget) return;
      isPanningRef.current = true;
      const touch = e.touches[0];
      panStartRef.current = {
        x: touch.clientX - position.x,
        y: touch.clientY - position.y,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    if (e.touches.length === 2) {
      if (!zoomEnabled) return;
      e.preventDefault();
      const newDistance = getDistance(e.touches);
      const newScale = initialScaleRef.current * (newDistance / initialPinchDistanceRef.current);
      const clampedScale = Math.min(Math.max(minScale, newScale), maxScale);
      const newPosition = getBoundedPosition(position, clampedScale);
      setScale(clampedScale);
      setPosition(newPosition);
    } else if (e.touches.length === 1 && isPanningRef.current) {
      const touch = e.touches[0];
      const newPos = {
        x: touch.clientX - panStartRef.current.x,
        y: touch.clientY - panStartRef.current.y,
      };
      setPosition(getBoundedPosition(newPos, scale));
    }
  };

  const handleTouchEnd = () => {
    isPanningRef.current = false;
  };

  const getDistance = (touches: React.TouchList) => {
    const touchesArray = Array.from(touches);
    const [touch1, touch2] = touchesArray;
    return Math.hypot(touch2.clientX - touch1.clientX, touch2.clientY - touch1.clientY);
  };

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const onWheel = (e: Event) => handleWheel(e as unknown as React.WheelEvent<HTMLElement>);
    const onMouseDown = (e: Event) => handleMouseDown(e as unknown as React.MouseEvent<HTMLElement>);
    const onMouseMove = (e: Event) => handleMouseMove(e as unknown as React.MouseEvent<HTMLElement>);
    const onMouseUpOrLeave = () => handleMouseUpOrLeave();
    const onTouchStart = (e: Event) => handleTouchStart(e as unknown as React.TouchEvent<HTMLElement>);
    const onTouchMove = (e: Event) => handleTouchMove(e as unknown as React.TouchEvent<HTMLElement>);
    const onTouchEnd = () => handleTouchEnd();

    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('mousedown', onMouseDown);
    element.addEventListener('mousemove', onMouseMove);
    element.addEventListener('touchstart', onTouchStart, { passive: false });
    element.addEventListener('touchmove', onTouchMove, { passive: false });
    element.addEventListener('mouseup', onMouseUpOrLeave);
    element.addEventListener('mouseleave', onMouseUpOrLeave);
    element.addEventListener('touchend', onTouchEnd);

    return () => {
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('mousedown', onMouseDown);
      element.removeEventListener('mousemove', onMouseMove);
      element.removeEventListener('mouseup', onMouseUpOrLeave);
      element.removeEventListener('mouseleave', onMouseUpOrLeave);
      element.removeEventListener('touchstart', onTouchStart);
      element.removeEventListener('touchmove', onTouchMove);
      element.removeEventListener('touchend', onTouchEnd);
    };
  }, [containerRef, scale, position, minScale, maxScale, panEnabled, zoomEnabled]);

  return { scale, position };
};

