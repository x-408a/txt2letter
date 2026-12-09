import { useEffect, useMemo, useState } from 'react';
import { createPdf, type PdfResult } from '../export/createPdf';
import type { Page } from '../layout/layout';
import type { Settings } from '../settings';

interface Props {
  pages: Page[];
  settings: Settings;
  onClose: () => void;
}

/** PDF を作って、保存のしかたを選んでもらう。
    アプリの中のブラウザ（iPad の Documents など）では使える方法が限られるので、共有・ダウンロード・開く・画像の長押しを並べる */
export function PdfDialog({ pages, settings, onClose }: Props) {
  const [done, setDone] = useState(0);
  const [result, setResult] = useState<PdfResult | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let created: PdfResult | null = null;
    createPdf(pages, settings, setDone, () => cancelled)
      .then((r) => {
        created = r;
        if (!cancelled) setResult(r);
        else r?.imageUrls.forEach((url) => URL.revokeObjectURL(url));
      })
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      cancelled = true;
      created?.imageUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [pages, settings]);

  const pdfUrl = useMemo(() => (result ? URL.createObjectURL(result.file) : ''), [result]);
  useEffect(() => () => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
  }, [pdfUrl]);

  const canShare = useMemo(() => {
    if (!result || typeof navigator.canShare !== 'function') return false;
    try {
      return navigator.canShare({ files: [result.file] });
    } catch {
      return false;
    }
  }, [result]);

  const share = async () => {
    if (!result) return;
    try {
      await navigator.share({ files: [result.file], title: result.file.name });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) {
        setError('共有できませんでした。ほかの方法をお試しください。');
      }
    }
  };

  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdf-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="dialog-header">
          <h2 id="pdf-dialog-title">PDFを保存</h2>
          <button type="button" className="dialog-close" onClick={onClose} aria-label="閉じる">
            ×
          </button>
        </header>

        {!result && !error && (
          <p className="dialog-status" role="status">
            PDFを作っています…（{done} / {pages.length}枚）
          </p>
        )}
        {error && <p className="dialog-error">{error}</p>}

        {result && (
          <>
            <p className="dialog-status" role="status">
              {result.file.name}（{pages.length}枚・{Math.max(1, Math.round(result.file.size / 1024 / 1024))}MB）ができました。
            </p>
            <div className="dialog-actions">
              {canShare && (
                <button type="button" className="print-button" onClick={share}>
                  共有・保存
                </button>
              )}
              <a className="print-button" href={pdfUrl} download={result.file.name}>
                ダウンロード
              </a>
              <a className="secondary-button" href={pdfUrl} target="_blank" rel="noopener">
                PDFを開く
              </a>
            </div>
            <p className="dialog-note">
              うまく保存できないときは、下の画像を長押しすると1枚ずつ画像として保存できます。
            </p>
            <div className="dialog-images">
              {result.imageUrls.map((url, i) => (
                <img key={url} src={url} alt={`${i + 1}枚目`} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
