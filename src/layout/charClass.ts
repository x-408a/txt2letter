// 文字の種類の判定（半角／全角、禁則処理の対象）

/** 英字など ASCII の表示文字・空白。半マスに1文字置く（全角1文字＝英字2文字分） */
export function isAscii(ch: string): boolean {
  return ch.length === 1 && ch.charCodeAt(0) >= 0x20 && ch.charCodeAt(0) <= 0x7e;
}

/** 半角カナ。2文字で1マスにまとめる */
export function isHalfKana(ch: string): boolean {
  return ch.length === 1 && ch.charCodeAt(0) >= 0xff61 && ch.charCodeAt(0) <= 0xff9f;
}

/** 行頭禁則：行の頭に置かない文字 */
const LINE_START_FORBIDDEN = new Set([
  ...'、。，．,.',
  ...'）〕］｝〉》」』】〙〗〟’”｠»)]}',
  ...'‐゠–〜～ー',
  ...'？！‼⁇⁈⁉?!',
  ...'・：；:;',
  ...'ヽヾゝゞ々〻',
  ...'ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶㇰㇱㇲㇳㇴㇵㇶㇷㇸㇹㇺㇻㇼㇽㇾㇿ',
  ...'ｧｨｩｪｫｯｬｭｮｰ',
]);

/** 行末禁則：行の最後に置かない文字（開きかっこ） */
const LINE_END_FORBIDDEN = new Set([...'（〔［｛〈《「『【〘〖〝‘“｟«([{']);

/** ぶら下げできる文字（句読点） */
const HANGABLE = new Set([...'、。，．']);

/** マスの文字列の最初の文字が行頭禁則か（2文字のマスは最初の文字で判定） */
export function isLineStartForbidden(cell: string): boolean {
  return LINE_START_FORBIDDEN.has(firstChar(cell));
}

/** マスの文字列の最後の文字が行末禁則か */
export function isLineEndForbidden(cell: string): boolean {
  return LINE_END_FORBIDDEN.has(lastChar(cell));
}

export function isHangable(cell: string): boolean {
  return HANGABLE.has(cell);
}

/** 自動1字下げをしない段落の頭の文字（空白・開きかっこ） */
export function skipsAutoIndent(ch: string): boolean {
  return ch === ' ' || ch === '　' || LINE_END_FORBIDDEN.has(ch);
}

function firstChar(s: string): string {
  return Array.from(s)[0] ?? '';
}

function lastChar(s: string): string {
  const chars = Array.from(s);
  return chars[chars.length - 1] ?? '';
}
