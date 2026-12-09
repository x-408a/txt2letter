import { describe, expect, it } from 'vitest';
import { countChars, layout, toCells, wrapCells, type LayoutOptions, type Line } from './layout';

const base: LayoutOptions = { lines: 10, chars: 5, kinsoku: 'none', autoIndent: false, vertical: false };

/** 行を文字列にする（ぶら下げは「|」の後ろに付ける） */
function show(lines: Line[]): string[] {
  return lines.map((l) => l.cells.map((c) => c.text).join('') + (l.hang ? '|' + l.hang.text : ''));
}

function run(text: string, opts: Partial<LayoutOptions> = {}): string[][] {
  return layout(text, { ...base, ...opts }).map(show);
}

function cells(text: string, vertical: boolean): string[] {
  return toCells(text, vertical).map((c) => `${c.text}:${c.kind}`);
}

describe('toCells', () => {
  it('全角は1文字1マス', () => {
    expect(cells('あいう', false)).toEqual(['あ:full', 'い:full', 'う:full']);
  });

  it('英字は1文字ずつ半マス（空白も含む）', () => {
    expect(cells('a b', false)).toEqual(['a:latin', ' :latin', 'b:latin']);
    expect(toCells('ab', false).map((c) => c.width)).toEqual([1, 1]);
  });

  it('縦書きでは2桁までの数字だけのまとまりを縦中横の1マスにする', () => {
    expect(cells('10月3日', true)).toEqual(['10:tcy', '月:full', '3:tcy', '日:full']);
  });

  it('縦書きでも3桁以上の数字や英字まじりは英字として半マスずつ', () => {
    expect(cells('2026年A4', true)).toEqual([
      '2:latin', '0:latin', '2:latin', '6:latin', '年:full', 'A:latin', '4:latin',
    ]);
  });

  it('横書きでは数字も英字として半マスずつ', () => {
    expect(cells('10月', false)).toEqual(['1:latin', '0:latin', '月:full']);
  });

  it('半角カナは2文字で1マス、余った1文字も1マス', () => {
    expect(cells('ｱｲｳ', true)).toEqual(['ｱｲ:tcy', 'ｳ:tcy']);
  });

  it('絵文字・サロゲートペアは1文字', () => {
    expect(cells('👨‍👩‍👧𠮷', false)).toEqual(['👨‍👩‍👧:full', '𠮷:full']);
  });
});

describe('layout：折り返しと改行', () => {
  it('指定した文字数で折り返す', () => {
    expect(run('あいうえおかきく')).toEqual([['あいうえお', 'かきく']]);
  });

  it('改行と空行をそのまま行にする', () => {
    expect(run('あい\n\nう\r\nえ')).toEqual([['あい', '', 'う', 'え']]);
  });

  it('行頭の全角・半角空白を残し、タブは全角空白にする', () => {
    expect(run('　あ\n  い\n\tう')).toEqual([['　あ', '  い', '　う']]);
  });

  it('英字2文字で全角1文字分として折り返す', () => {
    expect(run('abcdefghijk')).toEqual([['abcdefghij', 'k']]);
  });

  it('英字が奇数文字でも、続く文字は半マスずれて詰めて置く', () => {
    expect(run('abcあいう', { chars: 3 })).toEqual([['abcあ', 'いう']]);
  });

  it('全角1文字が入らない半マスの余りは行末を空けて折り返す', () => {
    expect(run('abcあいう', { chars: 2 })).toEqual([['abc', 'あい', 'う']]);
  });

  it('空の文章でも1枚・1行になる', () => {
    expect(run('')).toEqual([['']]);
  });
});

describe('layout：ページ分け', () => {
  it('行数を超えたら次の枚へ送る', () => {
    expect(run('あ\nい\nう\nえ\nお', { lines: 2 })).toEqual([['あ', 'い'], ['う', 'え'], ['お']]);
  });
});

describe('layout：自動1字下げ', () => {
  it('段落の頭に全角空白を足す', () => {
    expect(run('あいう\nえお', { autoIndent: true })).toEqual([['　あいう', '　えお']]);
  });

  it('空白・開きかっこで始まる段落と空行には足さない', () => {
    expect(run('　あ\n「い」\n\nう', { autoIndent: true })).toEqual([
      ['　あ', '「い」', '', '　う'],
    ]);
  });
});

describe('layout：禁則処理', () => {
  it('なし：句読点が行頭に来てもそのまま', () => {
    expect(run('あいうえお。かき')).toEqual([['あいうえお', '。かき']]);
  });

  it('ぶら下げ：行頭に来る句読点を前の行の外に出す', () => {
    expect(run('あいうえお。かき', { kinsoku: 'hang' })).toEqual([['あいうえお|。', 'かき']]);
  });

  it('ぶら下げ：句読点以外の行頭禁則は追い出す', () => {
    expect(run('あいうえお」かき', { kinsoku: 'hang' })).toEqual([['あいうえ', 'お」かき']]);
  });

  it('ぶら下げ：句読点の次も行頭禁則なら追い出す', () => {
    expect(run('あいうえお。」か', { kinsoku: 'hang' })).toEqual([['あいうえ', 'お。」か']]);
  });

  it('追い出し：行頭禁則の前の文字を次の行へ送る', () => {
    expect(run('あいうえお。かき', { kinsoku: 'push' })).toEqual([['あいうえ', 'お。かき']]);
  });

  it('追い出し：行頭禁則が続くときはさらに送る', () => {
    expect(run('あいうえお」。か', { kinsoku: 'push' })).toEqual([['あいうえ', 'お」。か']]);
    expect(run('あいうえ」」。か', { kinsoku: 'push' })).toEqual([['あいう', 'え」」。か']]);
  });

  it('追い出し：行末の開きかっこを次の行へ送る', () => {
    expect(run('あいうえ「かき」', { kinsoku: 'push' })).toEqual([['あいうえ', '「かき」']]);
  });

  it('追い出し：小さい「っ」と長音も行頭に置かない', () => {
    expect(run('あいうえおっか', { kinsoku: 'push' })).toEqual([['あいうえ', 'おっか']]);
    expect(run('あいうえおーか', { kinsoku: 'push' })).toEqual([['あいうえ', 'おーか']]);
  });

  it('1行の中で収まらないときはそのまま折り返す', () => {
    expect(show(wrapCells(toCells('。。。。', false), 2, 'push'))).toEqual(['。。', '。。']);
  });
});

describe('countChars', () => {
  it('改行を除き、絵文字も1文字で数える', () => {
    expect(countChars('あ\r\nい\n👍ab')).toBe(5);
  });
});
