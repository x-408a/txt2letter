// 文章を便箋のマスに割り当てる（React に依存しない純粋な処理）
// 位置と長さは半マス単位で数える（全角1文字＝2、英字1文字＝1）。

import {
  isAscii,
  isHalfKana,
  isHangable,
  isLineEndForbidden,
  isLineStartForbidden,
  skipsAutoIndent,
} from './charClass';

/** 禁則処理：なし／ぶら下げ／追い出し */
export type Kinsoku = 'none' | 'hang' | 'push';

export interface LayoutOptions {
  /** 1枚の行数 */
  lines: number;
  /** 1行の文字数（全角換算） */
  chars: number;
  kinsoku: Kinsoku;
  /** 段落の頭を自動で1字下げる */
  autoIndent: boolean;
  /** 縦書き（2桁までの数字を縦中横にする） */
  vertical: boolean;
}

/**
 * full：全角1文字（1マス）
 * latin：英字1文字（半マス。縦書きでは横に寝かせる）
 * tcy：縦中横にする1マス（縦書きの2桁までの数字、半角カナ2文字）
 */
export type CellKind = 'full' | 'latin' | 'tcy';

export interface Cell {
  text: string;
  kind: CellKind;
  /** 半マス単位の長さ（full・tcy は 2、latin は 1） */
  width: number;
}

export interface Line {
  cells: Cell[];
  /** 行の外にぶら下げる句読点 */
  hang?: Cell;
}

export type Page = Line[];

const FULL_SPACE = '　';

const segmenter = new Intl.Segmenter('ja', { granularity: 'grapheme' });

function graphemes(text: string): string[] {
  return Array.from(segmenter.segment(text), (s) => s.segment);
}

/** 文字数（改行を除く。絵文字なども1文字） */
export function countChars(text: string): number {
  return graphemes(text.replace(/\r\n?|\n/g, '')).length;
}

/** 段落の文字をマスに分ける */
export function toCells(paragraph: string, vertical: boolean): Cell[] {
  const gs = graphemes(paragraph);
  const cells: Cell[] = [];
  let i = 0;
  while (i < gs.length) {
    let j = i + 1;
    if (isAscii(gs[i])) {
      while (j < gs.length && isAscii(gs[j])) j++;
      const run = gs.slice(i, j).join('');
      if (vertical && /^[0-9]{1,2}$/.test(run)) {
        // 縦書きの2桁までの数字は縦中横で1マス
        cells.push({ text: run, kind: 'tcy', width: 2 });
      } else {
        for (const ch of gs.slice(i, j)) cells.push({ text: ch, kind: 'latin', width: 1 });
      }
    } else if (isHalfKana(gs[i])) {
      // 半角カナは2文字ずつ1マス（余った1文字も1マス）
      while (j < gs.length && isHalfKana(gs[j])) j++;
      for (let k = i; k < j; k += 2) cells.push({ text: gs.slice(k, k + 2).join(''), kind: 'tcy', width: 2 });
    } else {
      cells.push({ text: gs[i], kind: 'full', width: 2 });
    }
    i = j;
  }
  return cells;
}

/** 1段落のマスを行に折り返す（1行は chars マス＝chars * 2 の半マス） */
export function wrapCells(cells: Cell[], chars: number, kinsoku: Kinsoku): Line[] {
  if (cells.length === 0) return [{ cells: [] }];

  const capacity = chars * 2;
  const lines: Line[] = [];
  let i = 0;
  while (i < cells.length) {
    // 1行に入るところまで進める
    let end = i;
    let used = 0;
    while (end < cells.length && used + cells[end].width <= capacity) {
      used += cells[end].width;
      end++;
    }
    if (end === i) end = i + 1;
    if (end >= cells.length) {
      lines.push({ cells: cells.slice(i) });
      break;
    }
    if (kinsoku === 'none') {
      lines.push({ cells: cells.slice(i, end) });
      i = end;
      continue;
    }

    const head = cells[end];
    const afterHead = cells[end + 1];
    if (
      kinsoku === 'hang' &&
      isHangable(head.text) &&
      !(afterHead && isLineStartForbidden(afterHead.text))
    ) {
      lines.push({ cells: cells.slice(i, end), hang: head });
      i = end + 1;
      continue;
    }

    // 追い出し：次の行の頭が行頭禁則、または行末が行末禁則なら、行末の文字を次の行へ送る
    let j = end;
    while (
      j > i + 1 &&
      (isLineStartForbidden(cells[j].text) || isLineEndForbidden(cells[j - 1].text))
    ) {
      j--;
    }
    if (isLineStartForbidden(cells[j].text) || isLineEndForbidden(cells[j - 1].text)) {
      // 1行の中で収まる位置が見つからないときは、そのまま折り返す
      j = end;
    }
    lines.push({ cells: cells.slice(i, j) });
    i = j;
  }
  return lines;
}

/** 文章を便箋のページに整形する */
export function layout(text: string, options: LayoutOptions): Page[] {
  const chars = Math.max(1, Math.floor(options.chars));
  const linesPerPage = Math.max(1, Math.floor(options.lines));

  const allLines: Line[] = [];
  for (const raw of text.split(/\r\n?|\n/)) {
    let paragraph = raw.replace(/\t/g, FULL_SPACE);
    if (options.autoIndent && paragraph !== '' && !skipsAutoIndent(graphemes(paragraph)[0])) {
      paragraph = FULL_SPACE + paragraph;
    }
    allLines.push(...wrapCells(toCells(paragraph, options.vertical), chars, options.kinsoku));
  }

  const pages: Page[] = [];
  for (let i = 0; i < allLines.length; i += linesPerPage) {
    pages.push(allLines.slice(i, i + linesPerPage));
  }
  return pages;
}
