// 便箋1枚を canvas に描く（PDF 用）。
// canvas には縦書きの機能がないので、縦書き用の字形（句読点の位置、かっこ・長音の向き、英字を寝かせる）はここで描き分ける。

import type { Cell, Page } from '../layout/layout';
import { cellBox, metrics, PAPER_H, PAPER_W, patternShapes, placeCells } from '../layout/geometry';
import type { FontFamily, Settings } from '../settings';

// styles.css の .font-mincho / .font-gothic と同じ並び
const FONT_STACK: Record<FontFamily, string> = {
  mincho: '"Hiragino Mincho ProN", "Yu Mincho", "YuMincho", "Noto Serif JP", "MS PMincho", serif',
  gothic: '"Hiragino Sans", "Yu Gothic", "YuGothic", "Noto Sans JP", "Meiryo", sans-serif',
};

const PAPER_COLOR = '#ffffff';
const INK_COLOR = '#000000';
const RULE_COLOR = '#8aa0b4';

/** 縦書きで、開きかっこはマスの下寄り、閉じかっこは上寄りに置き、右に90度回す */
const OPENING_BRACKETS = new Set([...'（〔［｛〈《「『【〘〖｟〝']);
const CLOSING_BRACKETS = new Set([...'）〕］｝〉》」』】〙〗｠〟']);

/** 縦書きで右に90度回して、マスの中央に置く文字（長音・ダッシュ・波線・三点リーダーなど） */
const ROTATE_IN_VERTICAL = new Set([...'ー―—‐–－〜～…‥＝：；＜＞']);

/** 縦書きでマスの右上に置く句読点 */
const PUNCTUATION = new Set([...'、。，．']);

/** 縦書きで少し右上に寄せる小書きの仮名 */
const SMALL_KANA = new Set([...'ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶ']);

/** 文字を (cx, cy) を中心に描く。maxWidth を超える字は横に縮める */
function drawGlyph(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, maxWidth?: number) {
  const width = ctx.measureText(text).width;
  if (maxWidth && width > maxWidth) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(maxWidth / width, 1);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  } else {
    ctx.fillText(text, cx, cy);
  }
}

function drawRotated(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, maxWidth?: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 2);
  drawGlyph(ctx, text, 0, 0, maxWidth);
  ctx.restore();
}

/** 描く位置から見た、字のインクの範囲 */
interface Ink {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** 字のインクの範囲を測る。rotated なら右に90度回したあとの範囲 */
function measureInk(ctx: CanvasRenderingContext2D, text: string, rotated: boolean): Ink {
  const mt = ctx.measureText(text);
  const ink = {
    left: -mt.actualBoundingBoxLeft,
    right: mt.actualBoundingBoxRight,
    top: -mt.actualBoundingBoxAscent,
    bottom: mt.actualBoundingBoxDescent,
  };
  // 右に90度回すと (x, y) は (-y, x) に移る
  return rotated ? { left: -ink.bottom, right: -ink.top, top: ink.left, bottom: ink.right } : ink;
}

/**
 * 字のインクの範囲を測って置き場所を決める（書体によって字の位置が違っても、同じ場所に来るように）。
 * place はインクの範囲を受け取り、描く位置を返す
 */
function drawPlaced(
  ctx: CanvasRenderingContext2D,
  text: string,
  rotated: boolean,
  place: (ink: Ink) => [number, number],
) {
  const [x, y] = place(measureInk(ctx, text, rotated));
  if (rotated) drawRotated(ctx, text, x, y);
  else ctx.fillText(text, x, y);
}

function drawCell(
  ctx: CanvasRenderingContext2D,
  cell: Cell,
  vertical: boolean,
  box: { left: number; top: number; width: number; height: number },
  em: number,
) {
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  const text = cell.text;
  const centerX = (ink: Ink) => cx - (ink.left + ink.right) / 2;
  const centerY = (ink: Ink) => cy - (ink.top + ink.bottom) / 2;

  if (cell.kind === 'latin') {
    // 英字は半マスに1文字。縦書きでは横に寝かせる
    if (vertical) drawRotated(ctx, text, cx, cy, em * 0.55);
    else drawGlyph(ctx, text, cx, cy, em * 0.55);
    return;
  }
  if (cell.kind === 'tcy') {
    // 縦中横・半角カナ2文字は、横に並べて1文字分の幅に収める
    drawGlyph(ctx, text, cx, cy, em);
    return;
  }
  if (vertical) {
    if (OPENING_BRACKETS.has(text)) {
      drawPlaced(ctx, text, true, (ink) => [centerX(ink), cy + em * 0.45 - ink.bottom]);
      return;
    }
    if (CLOSING_BRACKETS.has(text)) {
      drawPlaced(ctx, text, true, (ink) => [centerX(ink), cy - em * 0.45 - ink.top]);
      return;
    }
    if (ROTATE_IN_VERTICAL.has(text)) {
      drawPlaced(ctx, text, true, (ink) => [centerX(ink), centerY(ink)]);
      return;
    }
    if (PUNCTUATION.has(text)) {
      // インクの中心をマスの右上（中心から右へ・上へ 0.27em）に置く
      drawPlaced(ctx, text, false, (ink) => [
        cx + em * 0.27 - (ink.left + ink.right) / 2,
        cy - em * 0.27 - (ink.top + ink.bottom) / 2,
      ]);
      return;
    }
    if (SMALL_KANA.has(text)) {
      drawPlaced(ctx, text, false, (ink) => [
        cx + em * 0.08 - (ink.left + ink.right) / 2,
        cy - em * 0.08 - (ink.top + ink.bottom) / 2,
      ]);
      return;
    }
  }
  drawGlyph(ctx, text, cx, cy);
}

/** 便箋1枚を描く。pxPerMm は1mmあたりのピクセル数 */
export function drawPage(ctx: CanvasRenderingContext2D, page: Page, settings: Settings, pxPerMm: number) {
  const m = metrics(settings);
  const vertical = settings.direction === 'vertical';
  const canvas = ctx.canvas;

  ctx.save();
  ctx.fillStyle = PAPER_COLOR;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(pxPerMm, pxPerMm);

  // 柄
  const { lines, rects } = patternShapes(settings, m);
  ctx.strokeStyle = RULE_COLOR;
  ctx.lineWidth = 0.25;
  for (const [x, y, w, h] of rects) ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of lines) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();
  ctx.restore();

  // 文字はピクセル単位で描く（mm 単位だと字の大きさが 7px ほどになり、字のインクの範囲が正しく測れないため）
  const em = m.fontSize * pxPerMm;
  ctx.save();
  ctx.fillStyle = INK_COLOR;
  ctx.font = `500 ${em}px ${FONT_STACK[settings.font]}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  page.forEach((line, l) => {
    for (const { cell, offset } of placeCells(line)) {
      if (cell.text.trim() === '') continue;
      const box = cellBox(settings.direction, m, l, offset, cell.width);
      const boxPx = {
        left: box.left * pxPerMm,
        top: box.top * pxPerMm,
        width: box.width * pxPerMm,
        height: box.height * pxPerMm,
      };
      drawCell(ctx, cell, vertical, boxPx, em);
    }
  });
  ctx.restore();
}

/** 用紙の幅と高さ（px） */
export function pageSizePx(pxPerMm: number) {
  return { width: Math.round(PAPER_W * pxPerMm), height: Math.round(PAPER_H * pxPerMm) };
}
