import React from 'react';
import { EntityTable, Relationship } from '../types/database';

interface StaticSvgDiagramProps {
  tables: EntityTable[];
  relationships: Relationship[];
  svgId?: string;
}

const NODE_WIDTH = 250;
const HEADER_HEIGHT = 36;
const ROW_HEIGHT = 24;
const PADDING_BOTTOM = 8;

function getTableHeight(table: EntityTable): number {
  return HEADER_HEIGHT + table.columns.length * ROW_HEIGHT + PADDING_BOTTOM;
}

function getColumnAnchor(
  table: EntityTable,
  colName: string,
  otherTable: EntityTable
): { x: number; y: number; side: 'left' | 'right' } {
  const colIndex = Math.max(
    0,
    table.columns.findIndex((c) => c.name === colName)
  );
  const y = table.position.y + HEADER_HEIGHT + colIndex * ROW_HEIGHT + ROW_HEIGHT / 2;
  const centerSelf = table.position.x + NODE_WIDTH / 2;
  const centerOther = otherTable.position.x + NODE_WIDTH / 2;
  if (centerOther >= centerSelf) {
    return { x: table.position.x + NODE_WIDTH, y, side: 'right' };
  }
  return { x: table.position.x, y, side: 'left' };
}

export const StaticSvgDiagram: React.FC<StaticSvgDiagramProps> = ({
  tables,
  relationships,
  svgId = 'static-erd-svg',
}) => {
  const maxX = Math.max(...tables.map((t) => t.position.x + NODE_WIDTH), 960) + 60;
  const maxY = Math.max(...tables.map((t) => t.position.y + getTableHeight(t)), 780) + 60;
  const tableMap = new Map(tables.map((t) => [t.id, t]));

  return (
    <svg
      id={svgId}
      viewBox={`0 0 ${maxX} ${maxY}`}
      style={{ direction: 'ltr' }}
      className="h-auto w-full select-none bg-white"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="دیاگرام کامل پایگاه داده"
    >
      <defs>
        <pattern id="pdf-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="#e2e8f0" />
        </pattern>
      </defs>
      <rect width={maxX} height={maxY} fill="#ffffff" />
      <rect width={maxX} height={maxY} fill="url(#pdf-grid)" />

      {/* Relationships */}
      {relationships.map((rel) => {
        const fromTbl = tableMap.get(rel.fromTableId);
        const toTbl = tableMap.get(rel.toTableId);
        if (!fromTbl || !toTbl) return null;

        const start = getColumnAnchor(fromTbl, rel.fromColumn, toTbl);
        const end = getColumnAnchor(toTbl, rel.toColumn, fromTbl);

        const dx = Math.abs(end.x - start.x);
        const curveOffset = Math.max(48, dx * 0.42);
        const c1x = start.side === 'right' ? start.x + curveOffset : start.x - curveOffset;
        const c2x = end.side === 'right' ? end.x + curveOffset : end.x - curveOffset;
        const pathD = `M ${start.x} ${start.y} C ${c1x} ${start.y}, ${c2x} ${end.y}, ${end.x} ${end.y}`;

        // Marker near start (Many / FK side) & end (One / PK side)
        const fkDir = start.side === 'right' ? 1 : -1;
        const pkDir = end.side === 'right' ? 1 : -1;

        return (
          <g key={rel.id}>
            <path
              d={pathD}
              fill="none"
              stroke="#64748b"
              strokeWidth="1.6"
            />
            {/* Many (Crow's foot) or 1 marker on FK side */}
            {rel.cardinality === '1:N' ? (
              <g stroke="#2563eb" strokeWidth="1.6" fill="none">
                <line x1={start.x} y1={start.y} x2={start.x + fkDir * 11} y2={start.y - 6} />
                <line x1={start.x} y1={start.y} x2={start.x + fkDir * 11} y2={start.y + 6} />
              </g>
            ) : (
              <line
                x1={start.x + fkDir * 8}
                y1={start.y - 6}
                x2={start.x + fkDir * 8}
                y2={start.y + 6}
                stroke="#2563eb"
                strokeWidth="1.8"
              />
            )}
            {/* One marker on PK side */}
            <line
              x1={end.x + pkDir * 8}
              y1={end.y - 6}
              x2={end.x + pkDir * 8}
              y2={end.y + 6}
              stroke="#0f172a"
              strokeWidth="1.8"
            />
          </g>
        );
      })}

      {/* Entity Tables */}
      {tables.map((table) => {
        const h = getTableHeight(table);
        return (
          <g
            key={table.id}
            transform={`translate(${table.position.x}, ${table.position.y})`}
          >
            <rect
              width={NODE_WIDTH}
              height={h}
              rx="6"
              fill="#ffffff"
              stroke="#cbd5e1"
              strokeWidth="1.5"
            />
            <path
              d={`M 0 6 Q 0 0 6 0 L ${NODE_WIDTH - 6} 0 Q ${NODE_WIDTH} 0 ${NODE_WIDTH} 6 L ${NODE_WIDTH} ${HEADER_HEIGHT} L 0 ${HEADER_HEIGHT} Z`}
              fill="#0f172a"
            />
            <text
              x="12"
              y="22"
              fill="#ffffff"
              fontSize="12.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {table.name}
            </text>
            <text
              x={NODE_WIDTH - 12}
              y="22"
              fill="#94a3b8"
              fontSize="10.5"
              textAnchor="end"
              fontFamily="Vazirmatn, sans-serif"
            >
              {table.persianName}
            </text>

            {table.columns.map((col, idx) => {
              const rowY = HEADER_HEIGHT + idx * ROW_HEIGHT;
              const typeLabel = col.length
                ? `${col.dataType}(${col.length})`
                : col.dataType;
              const keyText = col.isPK && col.isFK
                ? 'PK,FK'
                : col.isPK
                ? 'PK'
                : col.isFK
                ? 'FK'
                : '';

              return (
                <g key={col.id} transform={`translate(0, ${rowY})`}>
                  {idx > 0 && (
                    <line
                      x1="0"
                      y1="0"
                      x2={NODE_WIDTH}
                      y2="0"
                      stroke="#f1f5f9"
                      strokeWidth="1"
                    />
                  )}
                  {keyText && (
                    <text
                      x="10"
                      y="16"
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                      fill={col.isPK ? '#1d4ed8' : '#b45309'}
                    >
                      {keyText}
                    </text>
                  )}
                  <text
                    x={keyText ? (keyText.length > 2 ? 48 : 34) : 12}
                    y="16"
                    fontSize="11"
                    fontWeight={col.isPK ? '600' : '400'}
                    fontFamily="JetBrains Mono, monospace"
                    fill="#0f172a"
                  >
                    {col.name}
                  </text>
                  <text
                    x={NODE_WIDTH - 10}
                    y="16"
                    fontSize="9.5"
                    textAnchor="end"
                    fontFamily="JetBrains Mono, monospace"
                    fill="#64748b"
                  >
                    {typeLabel}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
};
