import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { AUDIT_FINDINGS, FindingSeverity } from '../data/auditData';
import { KhatmaTab } from './KhatmaPhonePreview';

interface FindingsSectionProps {
  onFocusAppTab: (tab: KhatmaTab) => void;
  onViewFixedFile: (findingId: string) => void;
}

const SEVERITY_META: Record<
  FindingSeverity,
  { label: string; colorClass: string; Icon: React.FC<{ className?: string }> }
> = {
  critical: {
    label: 'خطأ برمجي حرج',
    colorClass: 'text-[#B91C1C]',
    Icon: AlertCircle,
  },
  security: {
    label: 'ثغرة أمنية',
    colorClass: 'text-[#B45309]',
    Icon: ShieldAlert,
  },
  ui: {
    label: 'ربط الواجهة',
    colorClass: 'text-[#1D4ED8]',
    Icon: Wrench,
  },
  strength: {
    label: 'نقطة قوة',
    colorClass: 'text-[#15803D]',
    Icon: CheckCircle2,
  },
};

export const FindingsSection: React.FC<FindingsSectionProps> = ({
  onFocusAppTab,
  onViewFixedFile,
}) => {
  const [filter, setFilter] = useState<'all' | FindingSeverity>('all');
  const [expandedId, setExpandedId] = useState<string | null>(AUDIT_FINDINGS[0].id);

  const visibleFindings =
    filter === 'all'
      ? AUDIT_FINDINGS
      : AUDIT_FINDINGS.filter((f) => f.severity === filter);

  return (
    <section id="findings" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201C]">نتائج المراجعة الفنية والأمنية</h2>
          <p className="text-sm text-[#4B5852] mt-1">
            فحص مباشر للكود المصدري وقواعد البيانات المرفقة مع الحل البرمجي المقترح لكل بند.
          </p>
        </div>

        {/* Segmented filter */}
        <div className="flex flex-wrap items-center gap-1 bg-white border border-[#E5E2D8] rounded-xl p-1">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'critical', label: 'أخطاء حرجة' },
              { id: 'security', label: 'أمان' },
              { id: 'ui', label: 'الواجهة' },
              { id: 'strength', label: 'نقاط قوة' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#123D30] text-white'
                  : 'text-[#4B5852] hover:text-[#17201C]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Findings List */}
      <div className="bg-white border border-[#E5E2D8] rounded-2xl divide-y divide-[#EAE7DE]">
        {visibleFindings.map((finding) => {
          const meta = SEVERITY_META[finding.severity];
          const Icon = meta.Icon;
          const isOpen = expandedId === finding.id;

          return (
            <div key={finding.id} className="p-5 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1 min-w-0">
                  {/* Unboxed metadata line */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`inline-flex items-center gap-1.5 font-bold ${meta.colorClass}`}>
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{meta.label}</span>
                    </span>
                    <span className="text-[#9AA39E]" aria-hidden="true">·</span>
                    <span className="font-mono text-[11px] text-[#4B5852]" dir="ltr">
                      {finding.file}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-[#17201C] leading-snug">
                    {finding.title}
                  </h3>
                  <p className="text-sm text-[#3F4A45] leading-relaxed">
                    {finding.summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : finding.id)}
                  className="px-3 py-2 rounded-lg border border-[#E5E2D8] hover:bg-[#F6F5F0] text-xs font-semibold text-[#17201C] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isOpen ? 'إخفاء الكود' : 'عرض الإصلاح'}</span>
                  {isOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {isOpen && (
                <div className="mt-4 pt-4 border-t border-[#EAE7DE] space-y-3">
                  <p className="text-xs text-[#3F4A45]">
                    <span className="font-bold text-[#17201C]">الأثر الفعلي: </span>
                    {finding.impact}
                  </p>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-3" dir="ltr">
                    <div className="bg-[#FAF8F4] border border-[#E5E2D8] rounded-xl p-3.5">
                      <p className="text-[11px] font-semibold text-[#B91C1C] mb-2 text-right" dir="rtl">
                        الكود الحالي
                      </p>
                      <pre className="text-[11.5px] leading-relaxed text-[#25302B] overflow-x-auto thin-scroll">
                        <code>{finding.beforeCode}</code>
                      </pre>
                    </div>
                    <div className="bg-[#F4F8F5] border border-[#CBE0D3] rounded-xl p-3.5">
                      <p className="text-[11px] font-semibold text-[#123D30] mb-2 text-right" dir="rtl">
                        التعديل المقترح
                      </p>
                      <pre className="text-[11.5px] leading-relaxed text-[#123D30] overflow-x-auto thin-scroll">
                        <code>{finding.afterCode}</code>
                      </pre>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-4">
                    <button
                      type="button"
                      onClick={() => onViewFixedFile(finding.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>عرض الملف المُصحَّح الكامل</span>
                    </button>
                    {finding.targetTab && (
                      <button
                        type="button"
                        onClick={() => onFocusAppTab(finding.targetTab!)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123D30] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>اعرض هذه الشاشة في معاينة التطبيق</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
