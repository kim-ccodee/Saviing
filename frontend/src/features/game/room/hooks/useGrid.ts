import type { RefObject } from 'react';
import { useState, useEffect } from 'react';
import type { TabId } from 'src/features/game/shop/types/item';

// --- [타입 정의] ---
export type GridType = 'floor' | 'leftWall' | 'rightWall';

interface Point {
  x: number;
  y: number;
}

export interface GridCell {
  id: string;
  gridType: GridType; // 그리드 셀이 속한 타입 추가
  center: Point;
  vertices: [Point, Point, Point, Point]; // TL, TR, BR, BL
}

export type SurfacePolygon = [Point, Point, Point, Point];

interface UseGridProps {
  scale: number;
  position: { x: number; y: number };
  roomImageRef: RefObject<HTMLImageElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  gridType: TabId | null;
}

interface Line {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

// --- [상수 정의] ---
const GRID_DIVISIONS = 24; // 각 영역을 몇 개의 셀로 나눌지

// 각 영역의 꼭짓점 4개를 이미지 크기 비율로 정의 (TL, TR, BR, BL)
const AREAS_CONFIG: Partial<Record<GridType, [Point, Point, Point, Point]>> = {
  leftWall: [
    { x: 0.063, y: 0.33 }, // 좌상단
    { x: 0.5, y: 0.04 }, // 우상단
    { x: 0.5, y: 0.39 }, // 우하단
    { x: 0.063, y: 0.673 }, // 좌하단
  ],
  rightWall: [
    { x: 0.502, y: 0.04 }, // 좌상단
    { x: 0.939, y: 0.32 }, // 우상단
    { x: 0.939, y: 0.68 }, // 우하단
    { x: 0.502, y: 0.39 }, // 좌하단
  ],
  floor: [
    { x: 0.065, y: 0.68 }, // 좌
    { x: 0.5, y: 0.395 }, // 상
    { x: 0.935, y: 0.678 }, // 우
    { x: 0.5, y: 0.96 }, // 하
  ],
};

// --- [훅 로직] ---
// 선형 보간(Linear Interpolation) 헬퍼 함수: 두 점 사이를 t만큼 보간하여 새로운 점 계산 -> 그리드의 선과 셀을 부드럽게 생성
const lerp = (p1: Point, p2: Point, t: number): Point => ({
  x: p1.x + (p2.x - p1.x) * t,
  y: p1.y + (p2.y - p1.y) * t,
});

export const useGrid = ({
  scale,
  position,
  roomImageRef,
  containerRef,
  gridType,
}: UseGridProps) => {
  // 화면에 그려질 실제 데이터
  const [gridLines, setGridLines] = useState<Line[]>([]);
  const [gridCells, setGridCells] = useState<GridCell[]>([]);
  const [surfacePolygon, setSurfacePolygon] = useState<SurfacePolygon | null>(null);

  // 의존성 배열 값이 변경될 때마다 그리드 다시 계산
  useEffect(() => {
    const corners = gridType ? AREAS_CONFIG[gridType as GridType] : undefined;

    const imageElement = roomImageRef.current;
    const containerElement = containerRef.current;

    if (!corners || !imageElement || !containerElement) {
      setGridLines([]);
      setGridCells([]);
      setSurfacePolygon(null);
      return;
    }

    const computeGrid = () => {
      if (!roomImageRef.current || !containerRef.current) {return;}

      const imgWidth = roomImageRef.current.offsetWidth;
      const imgHeight = roomImageRef.current.offsetHeight;

      if (imgWidth === 0 || imgHeight === 0) {
        return;
      }

      const newLines: Line[] = [];
      const newCells: GridCell[] = [];

      const [tl_rel, tr_rel, br_rel, bl_rel] = corners.map(p => ({
        x: imgWidth * p.x,
        y: imgHeight * p.y,
      }));

      for (let i = 0; i <= GRID_DIVISIONS; i++) {
        const t = i / GRID_DIVISIONS;

        const p1 = lerp(bl_rel, tl_rel, t);
        const p2 = lerp(br_rel, tr_rel, t);
        newLines.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });

        const p3 = lerp(tl_rel, tr_rel, t);
        const p4 = lerp(bl_rel, br_rel, t);
        newLines.push({ x1: p3.x, y1: p3.y, x2: p4.x, y2: p4.y });
      }

      for (let i = 0; i < GRID_DIVISIONS; i++) {
        for (let j = 0; j < GRID_DIVISIONS; j++) {
          const t_col_start = i / GRID_DIVISIONS;
          const t_col_end = (i + 1) / GRID_DIVISIONS;
          const t_row_start = j / GRID_DIVISIONS;
          const t_row_end = (j + 1) / GRID_DIVISIONS;

          const p_tl1 = lerp(bl_rel, tl_rel, t_row_end);
          const p_tl2 = lerp(br_rel, tr_rel, t_row_end);
          const tl = lerp(p_tl1, p_tl2, t_col_start);

          const p_tr1 = lerp(bl_rel, tl_rel, t_row_end);
          const p_tr2 = lerp(br_rel, tr_rel, t_row_end);
          const tr = lerp(p_tr1, p_tr2, t_col_end);

          const p_bl1 = lerp(bl_rel, tl_rel, t_row_start);
          const p_bl2 = lerp(br_rel, tr_rel, t_row_start);
          const bl = lerp(p_bl1, p_bl2, t_col_start);

          const p_br1 = lerp(bl_rel, tl_rel, t_row_start);
          const p_br2 = lerp(br_rel, tr_rel, t_row_start);
          const br = lerp(p_br1, p_br2, t_col_end);

          newCells.push({
            id: `${gridType}-${i}-${j}`,
            gridType: gridType as GridType,
            center: { x: 0, y: 0 },
            vertices: [tl, tr, br, bl] as [Point, Point, Point, Point],
          });
        }
      }

      const imageWidth = imgWidth;
      const imageHeight = imgHeight;
      const containerWidth = containerElement.offsetWidth;
      const containerHeight = containerElement.offsetHeight;

      const transformPoint = (p: Point) => ({
        x:
          (p.x - imageWidth / 2) * scale +
          imageWidth / 2 +
          position.x +
          containerWidth,
        y:
          (p.y - imageHeight / 2) * scale +
          imageHeight / 2 +
          position.y +
          containerHeight,
      });

      const finalLines = newLines.map(line => ({
        x1: transformPoint({ x: line.x1, y: line.y1 }).x,
        y1: transformPoint({ x: line.x1, y: line.y1 }).y,
        x2: transformPoint({ x: line.x2, y: line.y2 }).x,
        y2: transformPoint({ x: line.x2, y: line.y2 }).y,
      }));

      const finalCells = newCells.map(cell => {
        const [tl, tr, br, bl] = cell.vertices.map(transformPoint) as [
          Point,
          Point,
          Point,
          Point,
        ];
        return {
          ...cell,
          vertices: [tl, tr, br, bl] as [Point, Point, Point, Point],
          center: {
            x: (tl.x + tr.x + br.x + bl.x) / 4,
            y: (tl.y + tr.y + br.y + bl.y) / 4,
          },
        };
      });

      const polygon = [tl_rel, tr_rel, br_rel, bl_rel].map(transformPoint) as SurfacePolygon;

      setGridLines(finalLines);
      setGridCells(finalCells);
      setSurfacePolygon(polygon);
    };

    if (!imageElement.complete || imageElement.naturalWidth === 0 || imageElement.offsetWidth === 0) {
      const handleLoad = () => {
        computeGrid();
      };
      imageElement.addEventListener('load', handleLoad);

      return () => {
        imageElement.removeEventListener('load', handleLoad);
      };
    }

    computeGrid();
  }, [gridType, scale, position, roomImageRef, containerRef]);

  return { gridLines, gridCells, surfacePolygon };
};
