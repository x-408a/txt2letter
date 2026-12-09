import { describe, expect, it } from 'vitest';
import { buildPdf } from './pdf';

function latin1(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => String.fromCharCode(b)).join('');
}

describe('buildPdf', () => {
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0x01, 0x02, 0xff, 0xd9]);
  const pdf = latin1(buildPdf([
    { jpeg: fakeJpeg, width: 10, height: 14 },
    { jpeg: fakeJpeg, width: 10, height: 14 },
  ]));

  it('ページ数と画像の大きさが入る', () => {
    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(pdf).toContain('/Count 2');
    expect(pdf.match(/\/Type \/Page /g)).toHaveLength(2);
    expect(pdf).toContain('/Width 10 /Height 14');
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
  });

  it('相互参照表の位置が各オブジェクトの先頭を指す', () => {
    const startxref = Number(pdf.match(/startxref\n(\d+)/)![1]);
    expect(pdf.slice(startxref, startxref + 4)).toBe('xref');
    const entries = pdf.slice(startxref).match(/(\d{10}) 00000 n\r\n/g)!;
    expect(entries).toHaveLength(8);
    entries.forEach((entry, i) => {
      const offset = Number(entry.slice(0, 10));
      expect(pdf.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true);
    });
  });

  it('画像のデータの長さが /Length と合う', () => {
    expect(pdf).toContain(`/Length ${fakeJpeg.length} >>\nstream\n${latin1(fakeJpeg)}\nendstream`);
  });
});
