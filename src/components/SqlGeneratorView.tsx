import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { ProjectScenario, SqlDialect } from '../types/database';
import { generateFullSqlScript } from '../utils/sqlGenerator';

interface SqlGeneratorViewProps {
  scenario: ProjectScenario;
  dialect: SqlDialect;
  onChangeDialect: (d: SqlDialect) => void;
}

type SqlSectionMode = 'all' | 'ddl' | 'seed' | 'queries';

export const SqlGeneratorView: React.FC<SqlGeneratorViewProps> = ({
  scenario,
  dialect,
  onChangeDialect,
}) => {
  const [sectionMode, setSectionMode] = useState<SqlSectionMode>('all');
  const [copied, setCopied] = useState(false);

  const sqlCode = useMemo(() => {
    return generateFullSqlScript(scenario, dialect, {
      includeDdl: sectionMode === 'all' || sectionMode === 'ddl',
      includeSeed: sectionMode === 'all' || sectionMode === 'seed',
      includeQueries: sectionMode === 'all' || sectionMode === 'queries',
    });
  }, [scenario, dialect, sectionMode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sqlCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy
      const ta = document.createElement('textarea');
      ta.value = sqlCode;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadSql = () => {
    const blob = new Blob([sqlCode], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${scenario.databaseName}-${dialect}.sql`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lines = useMemo(() => sqlCode.split('\n'), [sqlCode]);

  return (
    <section aria-label="تولید خودکار کد SQL" className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="انتخاب موتور پایگاه داده"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {(
              [
                { id: 'tsql', label: 'SQL Server (T-SQL)' },
                { id: 'postgres', label: 'PostgreSQL' },
                { id: 'mysql', label: 'MySQL' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onChangeDialect(d.id)}
                className={`cursor-pointer rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  dialect === d.id
                    ? 'bg-white font-semibold text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="بخش‌های اسکریپت SQL"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {(
              [
                { id: 'all', label: 'اسکریپت کامل' },
                { id: 'ddl', label: 'ساخت جداول (DDL)' },
                { id: 'seed', label: 'داده‌های نمونه (INSERT)' },
                { id: 'queries', label: 'کوئری‌های گزارشی' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSectionMode(m.id)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  sectionMode === m.id
                    ? 'bg-white font-semibold text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span className="text-emerald-700">کپی شد</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>کپی کد SQL</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadSql}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>دانلود فایل .sql</span>
          </button>
        </div>
      </div>

      {/* Code Viewer */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2.5 text-xs text-slate-400">
          <span className="font-mono" dir="ltr">
            {scenario.databaseName}-{dialect}.sql
          </span>
          <span className="tabular-nums">{lines.length} خط کد</span>
        </div>

        <div className="max-h-[580px] overflow-auto p-4 font-mono text-xs leading-6" dir="ltr">
          <table className="w-full border-collapse text-left">
            <tbody>
              {lines.map((line, idx) => (
                <tr key={idx} className="hover:bg-slate-900/70">
                  <td className="w-10 select-none pr-4 text-right text-slate-600 tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="whitespace-pre text-slate-100">
                    {line || ' '}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Analytical Queries Overview */}
      {scenario.analyticalQueries.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-sm font-bold text-slate-900">
            کوئری‌های کاربردی پیشنهادی برای ارائه در دفاع پروژه
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {scenario.analyticalQueries.map((q) => (
              <div key={q.id} className="rounded-lg border border-slate-200 p-4">
                <h4 className="text-sm font-semibold text-slate-900">{q.title}</h4>
                <p className="mt-1 text-xs leading-6 text-slate-600">{q.purpose}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
