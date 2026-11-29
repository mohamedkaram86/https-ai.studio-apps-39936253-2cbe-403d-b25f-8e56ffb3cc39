import React, { useState } from 'react';
import { Check, Copy, Download, FileCheck2, FilePlus2 } from 'lucide-react';
import { FIXED_FILES, FixedFileItem } from '../data/fixedFiles';

interface FixedCodePanelProps {
  selectedFileId: string;
  onSelectFileId: (id: string) => void;
}

export const FixedCodePanel: React.FC<FixedCodePanelProps> = ({
  selectedFileId,
  onSelectFileId,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selected: FixedFileItem =
    FIXED_FILES.find((f) => f.id === selectedFileId) || FIXED_FILES[0];

  const handleCopy = async (item: FixedFileItem) => {
    try {
      await navigator.clipboard.writeText(item.content);
      setCopiedId(item.id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === item.id ? null : curr));
      }, 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const handleDownload = (item: FixedFileItem) => {
    const fileName = item.path.split('/').pop() || 'fixed_file.txt';
    const blob = new Blob([item.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="fixed-code" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201C]">
            الملفات المُصحَّحة (جاهزة للنسخ والتطبيق)
          </h2>
          <p className="text-sm text-[#4B5852] mt-1">
            تم إصلاح جميع الأخطاء البرمجية وثغرات قواعد الأمان وإضافة الملفات الناقصة (<span className="font-mono text-xs">AuthScreen</span> و <span className="font-mono text-xs">GroupDetailScreen</span> و <span className="font-mono text-xs">functions/src/index.ts</span>).
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#E5E2D8] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* File List */}
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-l border-[#EAE7DE] divide-y divide-[#EAE7DE] max-h-[560px] overflow-y-auto thin-scroll">
          {FIXED_FILES.map((file) => {
            const active = file.id === selected.id;
            const isNew = file.badge === 'ملف جديد';
            return (
              <button
                key={file.id}
                type="button"
                onClick={() => onSelectFileId(file.id)}
                className={`w-full text-right px-4 py-3 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active ? 'bg-[#F4F8F5]' : 'hover:bg-[#FAF9F5]'
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`font-mono text-xs truncate ${
                      active ? 'font-bold text-[#123D30]' : 'text-[#17201C]'
                    }`}
                    dir="ltr"
                  >
                    {file.path}
                  </p>
                  <p className="text-[11px] text-[#5A6660] truncate mt-0.5">{file.title}</p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                    isNew ? 'text-[#1D4ED8]' : 'text-[#15803D]'
                  }`}
                >
                  {isNew ? (
                    <FilePlus2 className="w-3.5 h-3.5" />
                  ) : (
                    <FileCheck2 className="w-3.5 h-3.5" />
                  )}
                  <span>{file.badge}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Code Viewer & Actions */}
        <div className="lg:col-span-8 p-5 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EAE7DE]">
            <div className="min-w-0">
              <p className="font-mono text-sm font-bold text-[#123D30] truncate" dir="ltr">
                {selected.path}
              </p>
              <p className="text-xs text-[#4B5852] mt-0.5">{selected.title}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy(selected)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E2D8] bg-white hover:bg-[#F6F5F0] text-xs font-semibold text-[#17201C] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedId === selected.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    <span className="text-[#15803D]">تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ الكود</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleDownload(selected)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#123D30] hover:bg-[#0D3025] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تنزيل الملف</span>
              </button>
            </div>
          </div>

          {/* Summary of applied fixes */}
          <ul className="space-y-1.5">
            {selected.fixesSummary.map((line, i) => (
              <li key={i} className="text-xs text-[#17201C] flex items-start gap-2">
                <span className="text-[#15803D] font-bold" aria-hidden="true">✓</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>

          {/* Code block */}
          <div className="bg-[#FAF8F4] border border-[#E5E2D8] rounded-xl p-4" dir="ltr">
            <pre className="text-[11.5px] leading-relaxed text-[#17201C] overflow-x-auto max-h-[440px] thin-scroll">
              <code>{selected.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
};
