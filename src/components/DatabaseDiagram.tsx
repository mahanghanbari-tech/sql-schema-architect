import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  KeyRound,
  Link2,
  Maximize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { EntityTable, ProjectScenario, Relationship } from '../types/database';
import { StaticSvgDiagram } from './StaticSvgDiagram';

interface DatabaseDiagramProps {
  scenario: ProjectScenario;
  onUpdateTablePosition: (tableId: string, pos: { x: number; y: number }) => void;
  onResetPositions: () => void;
}

const CARD_WIDTH = 254;
const HEADER_HEIGHT = 40;
const ROW_HEIGHT = 27;

function getAnchorPoint(
  source: EntityTable,
  colName: string,
  target: EntityTable
): { x: number; y: number; side: 'left' | 'right' } {
  const idx = Math.max(
    0,
    source.columns.findIndex((c) => c.name === colName)
  );
  const y = source.position.y + HEADER_HEIGHT + idx * ROW_HEIGHT + ROW_HEIGHT / 2;
  const sourceCenter = source.position.x + CARD_WIDTH / 2;
  const targetCenter = target.position.x + CARD_WIDTH / 2;

  if (targetCenter >= sourceCenter) {
    return { x: source.position.x + CARD_WIDTH, y, side: 'right' };
  }
  return { x: source.position.x, y, side: 'left' };
}

export const DatabaseDiagram: React.FC<DatabaseDiagramProps> = ({
  scenario,
  onUpdateTablePosition,
  onResetPositions,
}) => {
  const [selectedTableId, setSelectedTableId] = useState<string>(
    scenario.tables[0]?.id || ''
  );
  const [zoom, setZoom] = useState<number>(0.84);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [dragging, setDragging] = useState<{
    tableId: string;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const hiddenSvgWrapRef = useRef<HTMLDivElement>(null);

  const effectiveSelectedId = scenario.tables.some((t) => t.id === selectedTableId)
    ? selectedTableId
    : scenario.tables[0]?.id || '';

  const selectedTable = scenario.tables.find((t) => t.id === effectiveSelectedId);

  const tableMap = useMemo(
    () => new Map(scenario.tables.map((t) => [t.id, t])),
    [scenario.tables]
  );

  const relatedTableIds = useMemo(() => {
    const ids = new Set<string>();
    if (!effectiveSelectedId) return ids;
    ids.add(effectiveSelectedId);
    for (const rel of scenario.relationships) {
      if (rel.fromTableId === effectiveSelectedId) ids.add(rel.toTableId);
      if (rel.toTableId === effectiveSelectedId) ids.add(rel.fromTableId);
    }
    return ids;
  }, [effectiveSelectedId, scenario.relationships]);

  const canvasBounds = useMemo(() => {
    const maxX = Math.max(...scenario.tables.map((t) => t.position.x + CARD_WIDTH), 980) + 100;
    const maxY =
      Math.max(
        ...scenario.tables.map(
          (t) => t.position.y + HEADER_HEIGHT + t.columns.length * ROW_HEIGHT
        ),
        820
      ) + 100;
    return { width: maxX, height: maxY };
  }, [scenario.tables]);

  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    table: EntityTable
  ) => {
    e.stopPropagation();
    setSelectedTableId(table.id);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging({
      tableId: table.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: table.position.x,
      originY: table.position.y,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const dx = (e.clientX - dragging.startClientX) / zoom;
    const dy = (e.clientY - dragging.startClientY) / zoom;
    onUpdateTablePosition(dragging.tableId, {
      x: Math.max(20, Math.round((dragging.originX + dx) / 10) * 10),
      y: Math.max(20, Math.round((dragging.originY + dy) / 10) * 10),
    });
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  const handleDownloadSvg = () => {
    const svgEl = hiddenSvgWrapRef.current?.querySelector('svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgEl);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${scenario.databaseName}-diagram.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const incomingRels: Relationship[] = scenario.relationships.filter(
    (r) => r.toTableId === effectiveSelectedId
  );
  const outgoingRels: Relationship[] = scenario.relationships.filter(
    (r) => r.fromTableId === effectiveSelectedId
  );

  return (
    <section aria-label="دیاگرام تعاملی پایگاه داده" className="space-y-4">
      {/* Workspace Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <h2 className="font-bold text-slate-900">دیاگرام رابطه‌ای دیتابیس (ERD / Schema)</h2>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="text-xs text-slate-600 tabular-nums">
            {scenario.tables.length} جدول · {scenario.relationships.length} ارتباط PK/FK
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
              aria-label="کوچک‌نمایی دیاگرام"
              className="cursor-pointer rounded-md p-1.5 text-slate-600 hover:bg-white hover:text-slate-900"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="px-2 text-xs font-medium text-slate-700 tabular-nums" dir="ltr">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
              aria-label="بزرگ‌نمایی دیاگرام"
              className="cursor-pointer rounded-md p-1.5 text-slate-600 hover:bg-white hover:text-slate-900"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(0.84)}
              aria-label="بزرگ‌نمایی استاندارد"
              className="cursor-pointer rounded-md p-1.5 text-slate-600 hover:bg-white hover:text-slate-900"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              showLabels
                ? 'border-blue-200 bg-blue-50 text-blue-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {showLabels ? 'مخفی‌کردن برچسب روابط' : 'نمایش برچسب روابط'}
          </button>

          <button
            type="button"
            onClick={onResetPositions}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>چیدمان خودکار</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>دانلود دیاگرام SVG</span>
          </button>
        </div>
      </div>

      {/* Main Split Stage: Canvas + Inspector */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Interactive Canvas (9 cols) */}
        <div
          data-testid="diagram-canvas"
          className="relative h-[680px] overflow-auto rounded-xl border border-slate-200 bg-slate-50 lg:col-span-9"
          style={{
            backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        >
          <div
            dir="ltr"
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            style={{
              width: canvasBounds.width * zoom,
              height: canvasBounds.height * zoom,
              position: 'relative',
            }}
          >
            <div
              style={{
                width: canvasBounds.width,
                height: canvasBounds.height,
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
                position: 'relative',
              }}
            >
              {/* SVG Relationship Connectors */}
              <svg
                width={canvasBounds.width}
                height={canvasBounds.height}
                className="pointer-events-none absolute inset-0"
              >
                {scenario.relationships.map((rel) => {
                  const fromTbl = tableMap.get(rel.fromTableId);
                  const toTbl = tableMap.get(rel.toTableId);
                  if (!fromTbl || !toTbl) return null;

                  const start = getAnchorPoint(fromTbl, rel.fromColumn, toTbl);
                  const end = getAnchorPoint(toTbl, rel.toColumn, fromTbl);

                  const isHighlighted =
                    rel.fromTableId === effectiveSelectedId ||
                    rel.toTableId === effectiveSelectedId;

                  const dx = Math.abs(end.x - start.x);
                  const curve = Math.max(52, dx * 0.42);
                  const c1x =
                    start.side === 'right' ? start.x + curve : start.x - curve;
                  const c2x = end.side === 'right' ? end.x + curve : end.x - curve;

                  const pathD = `M ${start.x} ${start.y} C ${c1x} ${start.y}, ${c2x} ${end.y}, ${end.x} ${end.y}`;
                  const fkDir = start.side === 'right' ? 1 : -1;
                  const pkDir = end.side === 'right' ? 1 : -1;

                  const midX = (start.x + end.x) / 2;
                  const midY = (start.y + end.y) / 2;

                  const strokeColor = isHighlighted ? '#1d4ed8' : '#94a3b8';

                  return (
                    <g key={rel.id} opacity={isHighlighted ? 1 : 0.72}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isHighlighted ? 2.2 : 1.5}
                      />
                      {/* FK Side (Many or One) */}
                      {rel.cardinality === '1:N' ? (
                        <g stroke={strokeColor} strokeWidth={isHighlighted ? 2 : 1.5}>
                          <line
                            x1={start.x}
                            y1={start.y}
                            x2={start.x + fkDir * 12}
                            y2={start.y - 6}
                          />
                          <line
                            x1={start.x}
                            y1={start.y}
                            x2={start.x + fkDir * 12}
                            y2={start.y + 6}
                          />
                        </g>
                      ) : (
                        <line
                          x1={start.x + fkDir * 9}
                          y1={start.y - 6}
                          x2={start.x + fkDir * 9}
                          y2={start.y + 6}
                          stroke={strokeColor}
                          strokeWidth="2"
                        />
                      )}
                      {/* PK Side (One) */}
                      <line
                        x1={end.x + pkDir * 9}
                        y1={end.y - 6}
                        x2={end.x + pkDir * 9}
                        y2={end.y + 6}
                        stroke="#0f172a"
                        strokeWidth="2"
                      />
                      {showLabels && (
                        <g transform={`translate(${midX}, ${midY})`}>
                          <rect
                            x="-26"
                            y="-10"
                            width="52"
                            height="18"
                            rx="4"
                            fill="#ffffff"
                            stroke={isHighlighted ? '#bfdbfe' : '#e2e8f0'}
                          />
                          <text
                            x="0"
                            y="3"
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="600"
                            fontFamily="JetBrains Mono, monospace"
                            fill={isHighlighted ? '#1d4ed8' : '#475569'}
                          >
                            {rel.cardinality}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Draggable Table Cards */}
              {scenario.tables.map((table) => {
                const isSelected = table.id === effectiveSelectedId;
                const isConnected = relatedTableIds.has(table.id);

                return (
                  <div
                    key={table.id}
                    data-testid={`diagram-table-${table.name}`}
                    style={{
                      width: CARD_WIDTH,
                      left: table.position.x,
                      top: table.position.y,
                    }}
                    className={`absolute overflow-hidden rounded-lg border bg-white transition-shadow ${
                      isSelected
                        ? 'z-20 border-blue-600 shadow-md ring-2 ring-blue-600/20'
                        : isConnected
                        ? 'z-10 border-slate-400 shadow-sm'
                        : 'border-slate-300 opacity-90'
                    }`}
                  >
                    {/* Table Header (drag handle) */}
                    <div
                      onPointerDown={(e) => handlePointerDown(e, table)}
                      className={`flex cursor-grab items-center justify-between px-3 py-2 active:cursor-grabbing ${
                        isSelected ? 'bg-blue-700 text-white' : 'bg-slate-900 text-white'
                      }`}
                      style={{ height: HEADER_HEIGHT }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTableId(table.id);
                        }}
                        className="cursor-pointer font-mono text-xs font-bold tracking-tight text-white focus:outline-none"
                      >
                        {table.name}
                      </button>
                      <span
                        dir="rtl"
                        className="truncate text-[11px] font-medium text-slate-200 max-w-[115px]"
                      >
                        {table.persianName}
                      </span>
                    </div>

                    {/* Columns List */}
                    <div className="divide-y divide-slate-100">
                      {table.columns.map((col) => {
                        const typeStr = col.length
                          ? `${col.dataType}(${col.length})`
                          : col.dataType;

                        return (
                          <div
                            key={col.id}
                            style={{ height: ROW_HEIGHT }}
                            className={`flex items-center justify-between px-2.5 text-[11px] ${
                              col.isPK
                                ? 'bg-blue-50/40 font-semibold text-slate-900'
                                : 'text-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 overflow-hidden">
                              {col.isPK ? (
                                <KeyRound
                                  className="h-3 w-3 shrink-0 text-blue-700"
                                  aria-label="کلید اصلی"
                                />
                              ) : col.isFK ? (
                                <Link2
                                  className="h-3 w-3 shrink-0 text-amber-700"
                                  aria-label="کلید خارجی"
                                />
                              ) : (
                                <span className="inline-block w-3 shrink-0" />
                              )}
                              <span className="truncate font-mono">{col.name}</span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px] text-slate-500">
                              {(col.isPK || col.isFK) && (
                                <span
                                  className={`font-bold ${
                                    col.isPK ? 'text-blue-700' : 'text-amber-700'
                                  }`}
                                >
                                  {col.isPK && col.isFK
                                    ? 'PK,FK'
                                    : col.isPK
                                    ? 'PK'
                                    : 'FK'}
                                </span>
                              )}
                              <span>{typeStr}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side Inspector (3 cols) */}
        <aside
          aria-label="بازرس جزئیات جدول"
          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-3"
        >
          {selectedTable ? (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-mono text-base font-bold text-slate-900" dir="ltr">
                    {selectedTable.name}
                  </h3>
                  <span className="text-xs font-medium text-slate-500">
                    {selectedTable.category}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-blue-800">
                  {selectedTable.persianName}
                </p>
                <p className="mt-2 text-xs leading-6 text-slate-600">
                  {selectedTable.description}
                </p>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-xs font-bold text-slate-900">
                  کلیدهای اصلی و خارجی
                </h4>
                <ul className="mt-2.5 space-y-2 text-xs">
                  {selectedTable.columns
                    .filter((c) => c.isPK || c.isFK)
                    .map((c) => (
                      <li
                        key={c.id}
                        className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2"
                      >
                        <div>
                          <div className="font-mono font-semibold text-slate-900" dir="ltr">
                            {c.name}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-600">
                            {c.persianTitle}
                            {c.references
                              ? ` ← مرجع: ${c.references.tableName}.${c.references.columnName}`
                              : ''}
                          </div>
                        </div>
                        <span
                          dir="ltr"
                          className={`font-mono text-[11px] font-bold ${
                            c.isPK ? 'text-blue-700' : 'text-amber-700'
                          }`}
                        >
                          {c.isPK && c.isFK ? 'PK/FK' : c.isPK ? 'PK' : 'FK'}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-xs font-bold text-slate-900">
                  ارتباطات جدول ({outgoingRels.length + incomingRels.length})
                </h4>
                <div className="mt-2.5 space-y-2 text-xs text-slate-600">
                  {outgoingRels.map((r) => {
                    const target = tableMap.get(r.toTableId);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedTableId(r.toTableId)}
                        className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-right transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                      >
                        <span>
                          وابسته به{' '}
                          <strong className="font-mono text-slate-900">
                            {target?.name}
                          </strong>
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-blue-700" dir="ltr">
                          {r.cardinality}
                        </span>
                      </button>
                    );
                  })}
                  {incomingRels.map((r) => {
                    const source = tableMap.get(r.fromTableId);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedTableId(r.fromTableId)}
                        className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-right transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                      >
                        <span>
                          مرجع برای{' '}
                          <strong className="font-mono text-slate-900">
                            {source?.name}
                          </strong>
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-slate-700" dir="ltr">
                          {r.cardinality}
                        </span>
                      </button>
                    );
                  })}
                  {outgoingRels.length === 0 && incomingRels.length === 0 && (
                    <p className="text-slate-500">هیچ ارتباطی ثبت نشده است.</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">یک جدول را برای مشاهده جزئیات انتخاب کنید.</p>
          )}

          <div className="mt-6 border-t border-slate-100 pt-4 text-[11px] leading-5 text-slate-500">
            راهنما: جداول روی بوم قابل جابه‌جایی (Drag) هستند و چیدمان جدید مستقیماً در خروجی SVG و PDF نیز اعمال می‌شود.
          </div>
        </aside>
      </div>

      {/* Off-screen clean SVG container for instant SVG download */}
      <div ref={hiddenSvgWrapRef} className="hidden" aria-hidden="true">
        <StaticSvgDiagram tables={scenario.tables} relationships={scenario.relationships} />
      </div>
    </section>
  );
};
