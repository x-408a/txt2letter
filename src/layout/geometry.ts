// 便箋の寸法とマスの位置（mm）。画面の表示と PDF 用の描画で同じ計算を使う。

import type { Direction, FontSize, Settings } from '../settings';
import type { Cell, Line } from './layout';

// 用紙は A4 縦（mm）
export const PAPER_W = 210;
export const PAPER_H = 297;
const MARGIN = 20;

const FONT_RATIO: Record<FontSize, number> = { small: 0.6, medium: 0.75, large: 0.9 };

export interface Metrics {
  /** 1文字分の送り（行の方向） */
  charPitch: number;
  /** 1行分の送り（行と行の間） */
  linePitch: number;
  fontSize: number;
}

export function metrics(settings: Settings): Metrics {
  const vertical = settings.direction === 'vertical';
  const along = (vertical ? PAPER_H : PAPER_W) - MARGIN * 2;
  const across = (vertical ? PAPER_W : PAPER_H) - MARGIN * 2;
  let charPitch = along / settings.chars;
  if (settings.kinsoku === 'hang') {
    // ぶら下げた句読点が用紙からはみ出さないよう、マスが余白より大きいときは詰める
    charPitch = Math.min(charPitch, (along + MARGIN) / (settings.chars + 1));
  }
  const linePitch = across / settings.lines;
  return { charPitch, linePitch, fontSize: Math.min(charPitch, linePitch) * FONT_RATIO[settings.fontSize] };
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** 行 lineIndex の、行頭から offset 半マス・長さ width 半マスの位置と大きさ（mm） */
export function cellBox(direction: Direction, m: Metrics, lineIndex: number, offset: number, width: number): Box {
  const half = m.charPitch / 2;
  if (direction === 'vertical') {
    return {
      left: PAPER_W - MARGIN - (lineIndex + 1) * m.linePitch,
      top: MARGIN + offset * half,
      width: m.linePitch,
      height: width * half,
    };
  }
  return {
    left: MARGIN + offset * half,
    top: MARGIN + lineIndex * m.linePitch,
    width: width * half,
    height: m.linePitch,
  };
}

/** 行のマスに、行頭からの位置（半マス単位）を付ける。ぶら下げの句読点は行の最後に付く */
export function placeCells(line: Line): { cell: Cell; offset: number }[] {
  const placed: { cell: Cell; offset: number }[] = [];
  let offset = 0;
  for (const cell of line.cells) {
    placed.push({ cell, offset });
    offset += cell.width;
  }
  if (line.hang) placed.push({ cell: line.hang, offset });
  return placed;
}

export interface PatternShapes {
  /** [x1, y1, x2, y2] */
  lines: [number, number, number, number][];
  /** [x, y, width, height] */
  rects: [number, number, number, number][];
}

/** 柄（罫線・マス目）の線 */
export function patternShapes(settings: Settings, m: Metrics): PatternShapes {
  const vertical = settings.direction === 'vertical';
  const shapes: PatternShapes = { lines: [], rects: [] };
  const length = settings.chars * m.charPitch;

  if (settings.pattern === 'ruled') {
    // 行と行の境目に線を引く
    for (let i = 0; i <= settings.lines; i++) {
      const offset = i * m.linePitch;
      shapes.lines.push(
        vertical
          ? [PAPER_W - MARGIN - offset, MARGIN, PAPER_W - MARGIN - offset, MARGIN + length]
          : [MARGIN, MARGIN + offset, MARGIN + length, MARGIN + offset],
      );
    }
  } else if (settings.pattern === 'grid') {
    // 原稿用紙のように、行の中ではマスを続け、行と行の間はあける
    const side = Math.min(m.charPitch, m.linePitch * 0.85);
    for (let l = 0; l < settings.lines; l++) {
      const box = cellBox(settings.direction, m, l, 0, 2);
      const x = vertical ? box.left + (box.width - side) / 2 : box.left;
      const y = vertical ? box.top : box.top + (box.height - side) / 2;
      const w = vertical ? side : length;
      const h = vertical ? length : side;
      shapes.rects.push([x, y, w, h]);
      for (let c = 1; c < settings.chars; c++) {
        const p = c * m.charPitch;
        shapes.lines.push(vertical ? [x, y + p, x + w, y + p] : [x + p, y, x + p, y + h]);
      }
    }
  }
  return shapes;
}
