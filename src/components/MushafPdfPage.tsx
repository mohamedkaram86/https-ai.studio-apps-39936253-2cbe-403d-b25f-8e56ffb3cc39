import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Loader2, RefreshCw } from 'lucide-react';
import { MUSHAF_PDF_URL, TOTAL_MUSHAF_PAGES } from '../data/surahPages';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

let cachedPdfPromise: Promise<pdfjsLib.PDFDocumentProxy> | null = null;

function getMushafPdfDocument(): Promise<pdfjsLib.PDFDocumentProxy> {
  if (!cachedPdfPromise) {
    const task = pdfjsLib.getDocument({
      url: MUSHAF_PDF_URL,
      disableAutoFetch: true,
      disableStream: false,
    });
    cachedPdfPromise = task.promise.catch((err) => {
      cachedPdfPromise = null;
      throw err;
    });
  }
  return cachedPdfPromise;
}

interface MushafPdfPageProps {
  page: number;
  className?: string;
}

export const MushafPdfPage: React.FC<MushafPdfPageProps> = ({
  page,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(320);
  const [rendering, setRendering] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [retrySeed, setRetrySeed] = useState<number>(0);

  const clampedPage = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, page));

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.floor(el.clientWidth);
      if (next > 40) {
        setContainerWidth(next);
      }
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let activeRenderTask: pdfjsLib.RenderTask | null = null;

    async function renderPage() {
      setRendering(true);
      setError(null);

      try {
        const pdf = await getMushafPdfDocument();
        if (cancelled) return;

        const pdfPage = await pdf.getPage(clampedPage);
        if (cancelled) return;

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const baseViewport = pdfPage.getViewport({ scale: 1 });
        const targetCssWidth = Math.max(200, containerWidth);
        const cssScale = targetCssWidth / baseViewport.width;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

        const renderViewport = pdfPage.getViewport({ scale: cssScale * dpr });
        canvas.width = Math.floor(renderViewport.width);
        canvas.height = Math.floor(renderViewport.height);
        canvas.style.width = `${Math.floor(baseViewport.width * cssScale)}px`;
        canvas.style.height = `${Math.floor(baseViewport.height * cssScale)}px`;

        activeRenderTask = pdfPage.render({
          canvas,
          canvasContext: ctx,
          viewport: renderViewport,
        });

        await activeRenderTask.promise;
        if (!cancelled) {
          setRendering(false);
        }
      } catch (err) {
        if (cancelled) return;
        const name = (err as { name?: string })?.name;
        if (name === 'RenderingCancelledException') return;
        setError('تعذر تحميل صفحة المصحف حالياً.');
        setRendering(false);
      }
    }

    renderPage();

    return () => {
      cancelled = true;
      if (activeRenderTask) {
        try {
          activeRenderTask.cancel();
        } catch {
          // ignore cancel errors
        }
      }
    };
  }, [clampedPage, containerWidth, retrySeed]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full flex items-center justify-center bg-[#FFFCF4] dark:bg-[#111A16] rounded-xl overflow-hidden ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="block max-w-full h-auto rounded-lg dark:invert-[0.91] dark:hue-rotate-180 dark:contrast-95"
        aria-label={`صفحة ${clampedPage} من المصحف الشريف`}
      />

      {rendering && !error && (
        <div className="absolute inset-0 bg-[#FFFCF4]/75 dark:bg-[#111A16]/80 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-[#123D30] dark:text-[#D9B96E]">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-[11px] font-semibold tabular-nums">
            جاري عرض صفحة {clampedPage}...
          </span>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 bg-[#FFFCF4] dark:bg-[#111A16] p-4 flex flex-col items-center justify-center text-center gap-2.5">
          <p className="text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">{error}</p>
          <button
            type="button"
            onClick={() => {
              cachedPdfPromise = null;
              setRetrySeed((s) => s + 1);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>إعادة المحاولة</span>
          </button>
          <a
            href={MUSHAF_PDF_URL}
            download="quran-karim.pdf"
            className="text-[11px] font-semibold text-[#123D30] dark:text-[#D9B96E] underline underline-offset-4"
          >
            تنزيل ملف المصحف PDF
          </a>
        </div>
      )}
    </div>
  );
};
