import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { ProjectScenario, SqlDialect, StudentMeta } from '../types/database';
import { generateFullSqlScript } from '../utils/sqlGenerator';
import { StaticSvgDiagram } from './StaticSvgDiagram';

interface PdfDeliverableViewProps {
  scenario: ProjectScenario;
  studentMeta: StudentMeta;
  dialect: SqlDialect;
}

export const PdfDeliverableView: React.FC<PdfDeliverableViewProps> = ({
  scenario,
  studentMeta,
  dialect,
}) => {
  const [includeNormalization, setIncludeNormalization] = useState(true);
  const [includeSql, setIncludeSql] = useState(true);

  const ddlOnlySql = useMemo(() => {
    return generateFullSqlScript(scenario, dialect, {
      includeDdl: true,
      includeSeed: false,
      includeQueries: false,
    });
  }, [scenario, dialect]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Control Strip (Hidden during print / PDF save) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-slate-900">
            پیش‌نمایش و تولید خروجی PDF پروژه پایانی
          </h2>
          <p className="text-xs text-slate-500">
            در پنجره چاپ مرورگر، گزینه Destination را روی «Save as PDF» قرار دهید تا تمام دیاگرام، جداول و کد SQL با کیفیت برداری ذخیره شوند.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={includeNormalization}
              onChange={(e) => setIncludeNormalization(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-700"
            />
            <span>شامل مستندات نرمال‌سازی</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={includeSql}
              onChange={(e) => setIncludeSql(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-700"
            />
            <span>شامل کد SQL</span>
          </label>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>چاپ / ذخیره فایل PDF</span>
          </button>
        </div>
      </div>

      {/* Printable A4 Academic Document Sheet */}
      <article
        aria-label="گزارش رسمی پروژه پایگاه داده"
        className="print-sheet mx-auto max-w-[210mm] rounded-xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12"
      >
        {/* Formal Header / Cover Metadata */}
        <header className="border-b-2 border-slate-900 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <span>{studentMeta.universityName || 'دانشگاه / دانشکده مهندسی کامپیوتر'}</span>
            <span>{studentMeta.semester || 'پروژه پایانی درس پایگاه داده‌ها'}</span>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold leading-snug text-slate-900">
            {studentMeta.projectTitle.trim() || scenario.title}
          </h1>
          <p className="mt-1 font-mono text-xs text-slate-500" dir="ltr">
            {scenario.subtitle} — Database: {scenario.databaseName} ({scenario.normalFormTarget})
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 text-xs sm:grid-cols-4">
            <div>
              <span className="text-slate-500">نام دانشجو: </span>
              <strong className="text-slate-900">
                {studentMeta.studentName || '—'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">شماره دانشجویی: </span>
              <strong className="font-mono text-slate-900" dir="ltr">
                {studentMeta.studentId || '—'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">استاد راهنما: </span>
              <strong className="text-slate-900">
                {studentMeta.professorName || '—'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">نام درس: </span>
              <strong className="text-slate-900">
                {studentMeta.courseName || 'پایگاه داده‌ها'}
              </strong>
            </div>
          </div>
        </header>

        {/* Section 1: Scenario & Business Rules */}
        <section className="mt-8 space-y-4">
          <h2 className="border-b border-slate-200 pb-2 text-base font-bold text-slate-900">
            ۱. موضوع، صورت مسئله و قوانین کسب‌وکار
          </h2>
          <p className="text-xs leading-7 text-slate-700">
            {scenario.problemStatement}
          </p>
          <p className="text-xs leading-7 text-slate-700">
            <strong>توجیه عملی پیاده‌سازی: </strong>
            {scenario.realWorldJustification}
          </p>
          <div>
            <h3 className="text-xs font-bold text-slate-900">
              قوانین اصلی حاکم بر داده‌ها:
            </h3>
            <ul className="mt-2 list-disc space-y-1 pr-5 text-xs leading-6 text-slate-700">
              {scenario.businessRules.map((rule, idx) => (
                <li key={idx}>{rule}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Section 2: Entities, Attributes, PK & FK */}
        <section className="mt-8 space-y-4">
          <h2 className="border-b border-slate-200 pb-2 text-base font-bold text-slate-900">
            ۲. موجودیت‌ها، صفات، کلیدهای اصلی (PK) و کلیدهای خارجی (FK)
          </h2>

          <div className="space-y-4">
            {scenario.tables.map((tbl, idx) => (
              <div
                key={tbl.id}
                className="print-avoid-break overflow-hidden rounded-lg border border-slate-300"
              >
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-3 py-2 text-xs">
                  <div className="font-bold text-slate-900">
                    {idx + 1}. جدول{' '}
                    <span className="font-mono" dir="ltr">
                      {tbl.name}
                    </span>{' '}
                    ({tbl.persianName})
                  </div>
                  <span className="text-[11px] text-slate-600">{tbl.category}</span>
                </div>
                <table className="w-full border-collapse text-right text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-3 py-1.5 font-medium">نام ستون</th>
                      <th className="px-3 py-1.5 font-medium">عنوان فارسی</th>
                      <th className="px-3 py-1.5 font-medium">نوع داده</th>
                      <th className="px-3 py-1.5 font-medium">کلید</th>
                      <th className="px-3 py-1.5 font-medium">مرجع / قید</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tbl.columns.map((col) => (
                      <tr key={col.id}>
                        <td className="px-3 py-1.5 font-mono font-semibold text-slate-900" dir="ltr">
                          {col.name}
                        </td>
                        <td className="px-3 py-1.5 text-slate-700">{col.persianTitle}</td>
                        <td className="px-3 py-1.5 font-mono text-slate-600" dir="ltr">
                          {col.length ? `${col.dataType}(${col.length})` : col.dataType}
                        </td>
                        <td className="px-3 py-1.5 font-mono font-bold text-slate-900" dir="ltr">
                          {col.isPK && col.isFK
                            ? 'PK, FK'
                            : col.isPK
                            ? 'PK'
                            : col.isFK
                            ? 'FK'
                            : '—'}
                        </td>
                        <td className="px-3 py-1.5 text-slate-600">
                          {col.references
                            ? `FK → ${col.references.tableName}.${col.references.columnName}`
                            : col.unique
                            ? 'UNIQUE'
                            : col.nullable === false || col.isPK
                            ? 'NOT NULL'
                            : 'NULL'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Normalization */}
        {includeNormalization && (
          <section className="print-break-before mt-8 space-y-4">
            <h2 className="border-b border-slate-200 pb-2 text-base font-bold text-slate-900">
              ۳. فرآیند نرمال‌سازی (1NF تا {scenario.normalFormTarget})
            </h2>
            <div className="space-y-4">
              {scenario.normalizationStages.map((st) => (
                <div
                  key={st.stage}
                  className="print-avoid-break rounded-lg border border-slate-200 p-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900">{st.title}</h3>
                    <span className="font-mono text-[11px] font-bold text-blue-700" dir="ltr">
                      {st.stage}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-6 text-slate-700">
                    {st.summary}
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pr-4 text-[11px] text-slate-600">
                    {st.rulesApplied.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 4: Database Diagram (Vector SVG) */}
        <section className="print-break-before mt-8 space-y-4">
          <h2 className="border-b border-slate-200 pb-2 text-base font-bold text-slate-900">
            ۴. دیاگرام رابطه‌ای پایگاه داده (Database Diagram)
          </h2>
          <p className="text-[11px] text-slate-600">
            در دیاگرام زیر تمامی جداول نرمال‌شده، کلیدهای اصلی (PK)، کلیدهای خارجی (FK) و نوع روابط (1:N و 1:1) نمایش داده شده‌اند.
          </p>
          <div className="print-avoid-break overflow-hidden rounded-lg border border-slate-300 bg-white p-2">
            <StaticSvgDiagram
              tables={scenario.tables}
              relationships={scenario.relationships}
              svgId="pdf-erd-svg"
            />
          </div>
        </section>

        {/* Section 5: SQL DDL Code */}
        {includeSql && (
          <section className="print-break-before mt-8 space-y-4">
            <h2 className="border-b border-slate-200 pb-2 text-base font-bold text-slate-900">
              ۵. کد SQL ساخت پایگاه داده و جداول (DDL)
            </h2>
            <pre
              dir="ltr"
              className="overflow-x-auto rounded-lg border border-slate-300 bg-slate-50 p-4 font-mono text-[10px] leading-5 text-slate-900"
            >
              {ddlOnlySql}
            </pre>
          </section>
        )}
      </article>
    </div>
  );
};
