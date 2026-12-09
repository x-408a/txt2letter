// 整形した便箋を画像に描いて PDF にする（ブラウザの印刷を使えない環境でも保存できるように）

import type { Page } from '../layout/layout';
import type { Settings } from '../settings';
import { drawPage, pageSizePx } from './drawPage';
import { buildPdf, type PdfImage } from './pdf';

/** 300dpi */
const PX_PER_MM = 300 / 25.4;
const JPEG_QUALITY = 0.92;

export interface PdfResult {
  file: File;
  /** 各ページの画像（長押しで保存する用） */
  imageUrls: string[];
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('画像を作れませんでした'))), type, quality);
  });
}

export function pdfFileName(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `便箋_${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}.pdf`;
}

export async function createPdf(
  pages: Page[],
  settings: Settings,
  onProgress: (done: number) => void,
  isCancelled: () => boolean,
): Promise<PdfResult | null> {
  await document.fonts?.ready;

  const { width, height } = pageSizePx(PX_PER_MM);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('この環境では画像を描けません');

  const images: PdfImage[] = [];
  const imageUrls: string[] = [];
  for (const page of pages) {
    if (isCancelled()) break;
    drawPage(ctx, page, settings, PX_PER_MM);
    const blob = await toBlob(canvas, 'image/jpeg', JPEG_QUALITY);
    images.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width, height });
    imageUrls.push(URL.createObjectURL(blob));
    onProgress(images.length);
  }
  // 大きな canvas のメモリをすぐ手放す（iPad はメモリが少ない）
  canvas.width = 0;
  canvas.height = 0;

  if (isCancelled()) {
    imageUrls.forEach((url) => URL.revokeObjectURL(url));
    return null;
  }
  const pdf = buildPdf(images);
  return {
    file: new File([pdf.buffer as ArrayBuffer], pdfFileName(), { type: 'application/pdf' }),
    imageUrls,
  };
}
