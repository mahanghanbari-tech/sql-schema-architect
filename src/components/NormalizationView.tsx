import React, { useState } from 'react';
import { CheckCircle2, Layers } from 'lucide-react';
import { ProjectScenario } from '../types/database';

interface NormalizationViewProps {
  scenario: ProjectScenario;
}

export const NormalizationView: React.FC<NormalizationViewProps> = ({
  scenario,
}) => {
  const [selectedStageIndex, setSelectedStageIndex] = useState(0);

  const stages = scenario.normalizationStages;
  const safeIndex = selectedStageIndex < stages.length ? selectedStageIndex : 0;
  const activeStage = stages[safeIndex];

  return (
    <section aria-label="فرآیند گام‌به‌گام نرمال‌سازی" className="space-y-6">
      {/* Header & Stage Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Layers className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <span>بند ۴ پروژه: رعایت کامل نرمال‌سازی در انتخاب موجودیت‌ها و ارتباط بین آن‌ها</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            مستندات گام‌به‌گام نرمال‌سازی ({scenario.normalFormTarget})
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="مراحل نرمال‌سازی"
          className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {stages.map((st, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={st.stage}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedStageIndex(idx)}
                className={`cursor-pointer rounded-md px-3.5 py-2 font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st.stage}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Stage Detail */}
      {activeStage && (
        <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
          <div className="border-b border-slate-100 pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">
                {activeStage.title}
              </h3>
              <span className="font-mono text-xs font-bold text-blue-700" dir="ltr">
                {activeStage.stage}
              </span>
            </div>
            <p className="mt-2 text-sm leading-7 text-slate-600">
              {activeStage.summary}
            </p>
            <p className="mt-3 text-xs font-semibold text-emerald-800">
              مسئله حل‌شده در این مرحله: {activeStage.problemSolved}
            </p>
          </div>

          {/* Rules Applied */}
          <div>
            <h4 className="text-xs font-bold text-slate-900">
              قوانین و تغییرات اعمال‌شده:
            </h4>
            <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
              {activeStage.rulesApplied.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Before & After Comparison Tables */}
          <div className="space-y-5 border-t border-slate-100 pt-5">
            {activeStage.beforeExample && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-amber-800">
                  وضعیت قبل از اعمال قانون — {activeStage.beforeExample.title}
                </h4>
                <div className="overflow-x-auto rounded-lg border border-amber-200 bg-amber-50/30">
                  <table className="w-full border-collapse text-right text-xs">
                    <thead>
                      <tr className="border-b border-amber-200 bg-amber-50/80 text-slate-700">
                        {activeStage.beforeExample.headers.map((h) => (
                          <th key={h} className="px-3.5 py-2.5 font-mono font-semibold" dir="ltr">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-100">
                      {activeStage.beforeExample.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3.5 py-2.5 text-slate-800">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div
              className={`grid grid-cols-1 gap-4 ${
                activeStage.afterExamples.length > 1 ? 'lg:grid-cols-2' : ''
              }`}
            >
              {activeStage.afterExamples.map((tbl, tIdx) => (
                <div key={tIdx} className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-900">
                    خروجی اصلاح‌شده — {tbl.title}
                  </h4>
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full border-collapse text-right text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                          {tbl.headers.map((h) => (
                            <th key={h} className="px-3.5 py-2.5 font-mono font-semibold" dir="ltr">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {tbl.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="px-3.5 py-2.5 text-slate-800">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
