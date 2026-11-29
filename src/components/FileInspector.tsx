import React, { useState } from 'react';
import { FileCode2, CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react';
import { ATTACHED_FILES, AttachedFileItem } from '../data/auditData';

export const FileInspector: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(ATTACHED_FILES[2].id);
  const selected: AttachedFileItem =
    ATTACHED_FILES.find((f) => f.id === selectedId) || ATTACHED_FILES[0];

  const renderStatus = (item: AttachedFileItem) => {
    if (item.status === 'needs-fix') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B91C1C]">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>{item.statusLabel}</span>
        </span>
      );
    }
    if (item.status === 'incomplete') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B45309]">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>{item.statusLabel}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D]">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>{item.statusLabel}</span>
      </span>
    );
  };

  return (
    <section id="files" className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#17201C]">مستكشف الملفات المرفقة</h2>
        <p className="text-sm text-[#4B5852] mt-1">
          اختر أي ملف من هيكل المشروع لاستعراض حالة التنفيذ والملاحظات البرمجية المرتبطة به.
        </p>
      </div>

      <div className="bg-white border border-[#E5E2D8] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* File List */}
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-l border-[#EAE7DE] divide-y divide-[#EAE7DE]">
          {ATTACHED_FILES.map((file) => {
            const active = file.id === selected.id;
            return (
              <button
                key={file.id}
                type="button"
                onClick={() => setSelectedId(file.id)}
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
                  <p className="text-[11px] text-[#5A6660] mt-0.5">{file.category}</p>
                </div>
                <div className="shrink-0">{renderStatus(file)}</div>
              </button>
            );
          })}
        </div>

        {/* File Details */}
        <div className="lg:col-span-7 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EAE7DE]">
              <div className="flex items-center gap-2 min-w-0">
                <FileCode2 className="w-4 h-4 text-[#123D30] shrink-0" />
                <span className="font-mono text-sm font-bold text-[#17201C] truncate" dir="ltr">
                  {selected.path}
                </span>
              </div>
              {renderStatus(selected)}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold text-[#4B5852]">ملاحظات المراجعة</h3>
              <ul className="space-y-2">
                {selected.notes.map((note, idx) => (
                  <li key={idx} className="text-sm text-[#17201C] flex items-start gap-2 leading-relaxed">
                    <span className="text-[#123D30] font-bold mt-0.5" aria-hidden="true">•</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-[#FAF8F4] border border-[#E5E2D8] rounded-xl p-3.5" dir="ltr">
            <p className="text-[11px] font-semibold text-[#4B5852] mb-2 text-right" dir="rtl">
              مقتطف من الملف المرفق
            </p>
            <pre className="text-[11.5px] leading-relaxed text-[#17201C] overflow-x-auto thin-scroll">
              <code>{selected.snippet}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
};
