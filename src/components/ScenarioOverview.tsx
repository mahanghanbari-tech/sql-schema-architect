import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  KeyRound,
  Link2,
  Plus,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import {
  ColumnDef,
  DataTypeCategory,
  EntityTable,
  ProjectScenario,
  Relationship,
  StudentMeta,
} from '../types/database';
import { validateScenarioSchema } from '../utils/sqlGenerator';

interface ScenarioOverviewProps {
  scenarios: ProjectScenario[];
  activeScenario: ProjectScenario;
  onSelectScenario: (id: string) => void;
  studentMeta: StudentMeta;
  onUpdateStudentMeta: (meta: StudentMeta) => void;
  onAddCustomTable: (table: EntityTable, newRel?: Relationship) => void;
  onGoToDiagram: () => void;
}

type TableFilter = 'all' | 'with_fk' | 'junction';

export const ScenarioOverview: React.FC<ScenarioOverviewProps> = ({
  scenarios,
  activeScenario,
  onSelectScenario,
  studentMeta,
  onUpdateStudentMeta,
  onAddCustomTable,
  onGoToDiagram,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [tableFilter, setTableFilter] = useState<TableFilter>('all');
  const [showMetaEditor, setShowMetaEditor] = useState(false);
  const [showAddTableModal, setShowAddTableModal] = useState(false);

  // Add Table Form State
  const [newTableName, setNewTableName] = useState('');
  const [newTablePersian, setNewTablePersian] = useState('');
  const [newPkName, setNewPkName] = useState('');
  const [newAttrName, setNewAttrName] = useState('');
  const [newAttrPersian, setNewAttrPersian] = useState('');
  const [newAttrType, setNewAttrType] = useState<DataTypeCategory>('NVARCHAR');
  const [parentTableId, setParentTableId] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  const schemaStats = useMemo(
    () => validateScenarioSchema(activeScenario),
    [activeScenario]
  );

  const filteredTables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeScenario.tables.filter((table) => {
      if (tableFilter === 'with_fk' && !table.columns.some((c) => c.isFK)) {
        return false;
      }
      if (tableFilter === 'junction' && table.category !== 'میانی / رابط') {
        return false;
      }
      if (!q) return true;
      if (
        table.name.toLowerCase().includes(q) ||
        table.persianName.toLowerCase().includes(q)
      ) {
        return true;
      }
      return table.columns.some(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.persianTitle.toLowerCase().includes(q)
      );
    });
  }, [activeScenario.tables, searchQuery, tableFilter]);

  const handleAddTableSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newTableName.trim().replace(/[^a-zA-Z0-9_]/g, '');
    const cleanPk = newPkName.trim().replace(/[^a-zA-Z0-9_]/g, '');
    const cleanAttr = newAttrName.trim().replace(/[^a-zA-Z0-9_]/g, '');

    if (!cleanName || !newTablePersian.trim() || !cleanPk || !cleanAttr) {
      setFormError('لطفاً نام جدول، عنوان فارسی، نام کلید اصلی و حداقل یک صفت را وارد کنید.');
      return;
    }

    if (
      activeScenario.tables.some(
        (t) => t.name.toLowerCase() === cleanName.toLowerCase()
      )
    ) {
      setFormError('جدولی با این نام انگلیسی از قبل وجود دارد.');
      return;
    }

    const tableId = `custom-${cleanName.toLowerCase()}-${Date.now()}`;
    const columns: ColumnDef[] = [
      {
        id: `${tableId}-pk`,
        name: cleanPk,
        persianTitle: `شناسه ${newTablePersian.trim()}`,
        dataType: 'INT',
        isPK: true,
        isAutoIncrement: true,
        nullable: false,
        description: 'کلید اصلی یکتا',
      },
    ];

    let newRel: Relationship | undefined;
    if (parentTableId) {
      const parentTable = activeScenario.tables.find((t) => t.id === parentTableId);
      const parentPk = parentTable?.columns.find((c) => c.isPK);
      if (parentTable && parentPk) {
        columns.push({
          id: `${tableId}-fk`,
          name: parentPk.name,
          persianTitle: parentPk.persianTitle,
          dataType: parentPk.dataType,
          isFK: true,
          nullable: false,
          references: {
            tableId: parentTable.id,
            tableName: parentTable.name,
            columnName: parentPk.name,
          },
          description: `کلید خارجی متصل به ${parentTable.name}`,
        });
        newRel = {
          id: `rel-${tableId}-${parentTable.id}`,
          fromTableId: tableId,
          fromColumn: parentPk.name,
          toTableId: parentTable.id,
          toColumn: parentPk.name,
          cardinality: '1:N',
          label: 'ارتباط سفارشی',
          onDelete: 'NO ACTION',
        };
      }
    }

    columns.push({
      id: `${tableId}-attr`,
      name: cleanAttr,
      persianTitle: newAttrPersian.trim() || cleanAttr,
      dataType: newAttrType,
      length: newAttrType === 'NVARCHAR' || newAttrType === 'VARCHAR' ? '120' : undefined,
      nullable: false,
      description: 'صفت توصیفی جدول',
    });

    const newTable: EntityTable = {
      id: tableId,
      name: cleanName,
      persianName: newTablePersian.trim(),
      category: parentTableId ? 'تراکنشی' : 'اصلی',
      description: 'موجودیت اضافه‌شده توسط کاربر به مدل پایگاه داده.',
      position: { x: 40, y: 940 },
      columns,
    };

    onAddCustomTable(newTable, newRel);
    setNewTableName('');
    setNewTablePersian('');
    setNewPkName('');
    setNewAttrName('');
    setNewAttrPersian('');
    setParentTableId('');
    setFormError('');
    setShowAddTableModal(false);
  };

  return (
    <div className="space-y-8">
      {/* Workspace Toolbar: Scenario Picker + Student Info Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div
          role="group"
          aria-label="انتخاب موضوع پروژه پایگاه داده"
          className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {scenarios.map((sc) => {
            const active = sc.id === activeScenario.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onSelectScenario(sc.id)}
                className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white font-semibold text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sc.domain}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowMetaEditor((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <UserCheck className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span>مشخصات دانشجو در PDF</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddTableModal(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-blue-300 hover:bg-blue-50/40 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <span>افزودن جدول دلخواه</span>
          </button>
        </div>
      </div>

      {/* Collapsible Student / Course Metadata Form */}
      {showMetaEditor && (
        <section
          aria-label="تنظیمات مشخصات دانشجو و استاد"
          className="rounded-xl border border-slate-200 bg-white p-6"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              مشخصات روی جلد و سربرگ فایل PDF نهایی
            </h2>
            <button
              type="button"
              onClick={() => setShowMetaEditor(false)}
              className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="بستن فرم مشخصات"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-slate-700">
              عنوان دلخواه پروژه
              <input
                type="text"
                value={studentMeta.projectTitle}
                onChange={(e) =>
                  onUpdateStudentMeta({ ...studentMeta, projectTitle: e.target.value })
                }
                placeholder={activeScenario.title}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              نام و نام خانوادگی دانشجو
              <input
                type="text"
                value={studentMeta.studentName}
                onChange={(e) =>
                  onUpdateStudentMeta({ ...studentMeta, studentName: e.target.value })
                }
                placeholder="مثلاً: ماهان قنبری"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              شماره دانشجویی
              <input
                type="text"
                dir="ltr"
                value={studentMeta.studentId}
                onChange={(e) =>
                  onUpdateStudentMeta({ ...studentMeta, studentId: e.target.value })
                }
                placeholder="401234567"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-left font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              نام استاد درس
              <input
                type="text"
                value={studentMeta.professorName}
                onChange={(e) =>
                  onUpdateStudentMeta({ ...studentMeta, professorName: e.target.value })
                }
                placeholder="دکتر ..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              نام دانشگاه
              <input
                type="text"
                value={studentMeta.universityName}
                onChange={(e) =>
                  onUpdateStudentMeta({ ...studentMeta, universityName: e.target.value })
                }
                placeholder="دانشگاه ..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              نام درس و نیم‌سال
              <input
                type="text"
                value={studentMeta.semester}
                onChange={(e) =>
                  onUpdateStudentMeta({ ...studentMeta, semester: e.target.value })
                }
                placeholder="پایگاه داده‌ها — پاییز ۱۴۰۵"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
          </div>
        </section>
      )}

      {/* Hero Project Summary & Metrics */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="max-w-3xl space-y-3">
            {/* Unboxed metadata with typographic separators */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span>موضوع پیشنهادی دنیای واقعی</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-700" dir="ltr">
                {activeScenario.databaseName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-emerald-700">
                تضمین سطح نرمال {activeScenario.normalFormTarget}
              </span>
            </div>

            <h1 className="text-balance text-2xl font-extrabold leading-snug text-slate-900 sm:text-3xl">
              {studentMeta.projectTitle.trim() || activeScenario.title}
            </h1>

            <p className="text-sm leading-7 text-slate-600">
              {activeScenario.problemStatement}
            </p>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onGoToDiagram}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <Database className="h-4 w-4" aria-hidden="true" />
              <span>مشاهده دیاگرام کامل</span>
            </button>
          </div>
        </div>

        {/* Clean 4-column tabular KPI row separated by hairlines */}
        <div className="mt-8 grid grid-cols-2 divide-y divide-slate-100 border-t border-slate-200 pt-6 sm:grid-cols-4 sm:divide-y-0 sm:divide-x sm:divide-x-reverse">
          <div className="px-4 py-2 first:pr-0">
            <div className="text-xs text-slate-500">تعداد موجودیت‌ها (جداول)</div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {schemaStats.tableCount}
            </div>
          </div>
          <div className="px-4 py-2">
            <div className="text-xs text-slate-500">مجموع صفات (ستون‌ها)</div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {schemaStats.columnCount}
            </div>
          </div>
          <div className="px-4 py-2">
            <div className="text-xs text-slate-500">کلیدهای اصلی و خارجی</div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              <span dir="ltr" className="inline-block">
                {schemaStats.pkCount} PK · {schemaStats.fkCount} FK
              </span>
            </div>
          </div>
          <div className="px-4 py-2">
            <div className="text-xs text-slate-500">یکپارچگی ارجاعی</div>
            <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{schemaStats.isValid ? 'معتبر (3NF)' : 'نیازمند بررسی'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Real-World Justification & Business Rules */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">
            ۰۱. توجیه پیاده‌سازی در دنیای واقعی
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            {activeScenario.realWorldJustification}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">
            ۰۲. قوانین کسب‌وکار و قیود طراحی (Business Rules)
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-6 text-slate-700">
            {activeScenario.businessRules.map((rule, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-1 font-mono text-xs font-bold text-blue-700 tabular-nums">
                  {String(i + 1).padStart(2, '0')}.
                </span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Entities, Attributes, PK & FK Dictionary */}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              ۰۳. فرهنگ داده: موجودیت‌ها، صفات، کلیدهای اصلی (PK) و خارجی (FK)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              فهرست کامل جداول، نوع داده ستون‌ها، کلیدها و جداول مرجع مطابق با استاندارد SQL
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو در جداول یا ستون‌ها..."
                aria-label="جستجو در جداول یا ستون‌ها"
                className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-9 pl-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'all', label: 'همه جداول' },
                  { id: 'with_fk', label: 'دارای FK' },
                  { id: 'junction', label: 'جداول میانی' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTableFilter(f.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    tableFilter === f.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tables List */}
        {filteredTables.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            جدول یا صفتی مطابق با جستجوی شما یافت نشد.
          </div>
        ) : (
          <div className="space-y-6">
            {filteredTables.map((table) => (
              <div key={table.id} className="overflow-hidden rounded-lg border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-mono text-sm font-bold text-slate-900" dir="ltr">
                      {table.name}
                    </h3>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-sm font-semibold text-blue-800">
                      {table.persianName}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-xs text-slate-500">نوع موجودیت: {table.category}</span>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {table.columns.length} صفت
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-white text-slate-500">
                        <th className="px-4 py-2.5 font-medium">نام ستون (SQL)</th>
                        <th className="px-4 py-2.5 font-medium">عنوان فارسی</th>
                        <th className="px-4 py-2.5 font-medium">نوع داده</th>
                        <th className="px-4 py-2.5 font-medium">نقش کلید</th>
                        <th className="px-4 py-2.5 font-medium">قید / مرجع کلید خارجی</th>
                        <th className="px-4 py-2.5 font-medium">توضیحات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {table.columns.map((col) => {
                        const typeStr = col.length
                          ? `${col.dataType}(${col.length})`
                          : col.dataType;
                        return (
                          <tr key={col.id} className="hover:bg-slate-50/80">
                            <td className="px-4 py-2.5 font-mono font-semibold text-slate-900" dir="ltr">
                              {col.name}
                            </td>
                            <td className="px-4 py-2.5 text-slate-800">{col.persianTitle}</td>
                            <td className="px-4 py-2.5 font-mono text-slate-600" dir="ltr">
                              {typeStr}
                            </td>
                            <td className="px-4 py-2.5">
                              {col.isPK && col.isFK ? (
                                <span className="inline-flex items-center gap-1 font-mono font-bold text-blue-700" dir="ltr">
                                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                                  PK, FK
                                </span>
                              ) : col.isPK ? (
                                <span className="inline-flex items-center gap-1 font-mono font-bold text-blue-700" dir="ltr">
                                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                                  PK
                                </span>
                              ) : col.isFK ? (
                                <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-700" dir="ltr">
                                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  FK
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-slate-600">
                              <div className="flex flex-wrap items-center gap-2">
                                <span>{col.nullable === false || col.isPK ? 'NOT NULL' : 'NULL'}</span>
                                {col.unique && !col.isPK && (
                                  <span className="font-mono text-[11px] text-slate-700">· UNIQUE</span>
                                )}
                                {col.references && (
                                  <span className="font-mono text-[11px] text-amber-800" dir="ltr">
                                    → {col.references.tableName}.{col.references.columnName}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-slate-600">{col.description}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add Custom Table Modal */}
      {showAddTableModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-table-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 id="add-table-title" className="text-base font-bold text-slate-900">
                افزودن موجودیت جدید به مدل پایگاه داده
              </h3>
              <button
                type="button"
                onClick={() => setShowAddTableModal(false)}
                aria-label="بستن پنجره"
                className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddTableSubmit} className="mt-4 space-y-4">
              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  نام انگلیسی جدول (SQL)
                  <input
                    type="text"
                    dir="ltr"
                    value={newTableName}
                    onChange={(e) => setNewTableName(e.target.value)}
                    placeholder="InsurancePlans"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-left font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  نام فارسی موجودیت
                  <input
                    type="text"
                    value={newTablePersian}
                    onChange={(e) => setNewTablePersian(e.target.value)}
                    placeholder="بیمه‌های درمانی"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  نام کلید اصلی (PK)
                  <input
                    type="text"
                    dir="ltr"
                    value={newPkName}
                    onChange={(e) => setNewPkName(e.target.value)}
                    placeholder="InsuranceID"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-left font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  اتصال کلید خارجی به جدول (اختیاری)
                  <select
                    value={parentTableId}
                    onChange={(e) => setParentTableId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">بدون کلید خارجی</option>
                    {activeScenario.tables.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.persianName})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block text-xs font-medium text-slate-700">
                  صفت نمونه (SQL)
                  <input
                    type="text"
                    dir="ltr"
                    value={newAttrName}
                    onChange={(e) => setNewAttrName(e.target.value)}
                    placeholder="PlanTitle"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-left font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  عنوان فارسی صفت
                  <input
                    type="text"
                    value={newAttrPersian}
                    onChange={(e) => setNewAttrPersian(e.target.value)}
                    placeholder="عنوان بیمه"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  نوع داده
                  <select
                    dir="ltr"
                    value={newAttrType}
                    onChange={(e) => setNewAttrType(e.target.value as DataTypeCategory)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value="NVARCHAR">NVARCHAR</option>
                    <option value="VARCHAR">VARCHAR</option>
                    <option value="INT">INT</option>
                    <option value="DECIMAL">DECIMAL</option>
                    <option value="DATE">DATE</option>
                    <option value="BIT">BIT</option>
                  </select>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddTableModal(false)}
                  className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  ثبت جدول در دیاگرام و SQL
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
