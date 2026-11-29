import React, { useState } from 'react';
import { CheckSquare, Square, Database, RotateCcw } from 'lucide-react';
import {
  ChecklistItem,
  INITIAL_CHECKLIST,
  SCHEMA_COLLECTIONS,
} from '../data/auditData';

export const ArchitectureChecklist: React.FC = () => {
  const [items, setItems] = useState<ChecklistItem[]>(INITIAL_CHECKLIST);

  const toggleItem = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const completedCount = items.filter((i) => i.done).length;

  return (
    <div className="space-y-8">
      {/* Firestore Schema Audit Table */}
      <section id="schema" className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201C]">مراجعة مخطط Firestore وقواعد الأمان</h2>
          <p className="text-sm text-[#4B5852] mt-1">
            تطابق المجموعات الموثقة في <span className="font-mono text-xs">firestore_schema.md</span> مع القواعد الفعلية في <span className="font-mono text-xs">firestore.rules</span>.
          </p>
        </div>

        <div className="bg-white border border-[#E5E2D8] rounded-2xl overflow-x-auto">
          <table className="w-full text-right border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-[#EAE7DE] bg-[#FAF9F5] text-xs font-bold text-[#4B5852]">
                <th className="py-3 px-4">المجموعة</th>
                <th className="py-3 px-4">الحقول الأساسية</th>
                <th className="py-3 px-4">حالة القواعد</th>
                <th className="py-3 px-4">التقييم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE7DE] text-xs">
              {SCHEMA_COLLECTIONS.map((col) => (
                <tr key={col.name} className="hover:bg-[#FAF9F5]">
                  <td className="py-3 px-4 font-mono font-semibold text-[#123D30]" dir="ltr">
                    <span className="inline-flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 shrink-0" />
                      <span>{col.name}</span>
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#4B5852] font-mono text-[11px]" dir="ltr">
                    {col.fields.join(', ')}
                  </td>
                  <td className="py-3 px-4 font-semibold whitespace-nowrap">
                    <span
                      className={
                        col.rulesStatus === 'محمي'
                          ? 'text-[#15803D]'
                          : col.rulesStatus === 'يحتاج تعديل'
                          ? 'text-[#B91C1C]'
                          : 'text-[#B45309]'
                      }
                    >
                      {col.rulesStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#3F4A45] leading-relaxed">{col.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Actionable Checklist */}
      <section id="checklist" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#17201C]">خطة الإصلاح قبل الإطلاق</h2>
            <p className="text-sm text-[#4B5852] mt-1 tabular-nums">
              أُنجز {completedCount} من أصل {items.length} خطوات مقترحة.
            </p>
          </div>
          {completedCount > 0 && (
            <button
              type="button"
              onClick={() => setItems(INITIAL_CHECKLIST)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E2D8] bg-white hover:bg-[#F6F5F0] text-xs font-semibold text-[#4B5852] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة ضبط</span>
            </button>
          )}
        </div>

        <div className="bg-white border border-[#E5E2D8] rounded-2xl divide-y divide-[#EAE7DE]">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleItem(item.id)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-[#FAF9F5] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                {item.done ? (
                  <CheckSquare className="w-4 h-4 text-[#123D30] shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-[#7D8782] shrink-0" />
                )}
                <span
                  className={`text-sm ${
                    item.done ? 'line-through text-[#7D8782]' : 'text-[#17201C]'
                  }`}
                >
                  {item.label}
                </span>
              </div>
              <span className="text-[11px] text-[#5A6660] whitespace-nowrap shrink-0">
                {item.group}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
