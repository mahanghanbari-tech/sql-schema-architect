import {
  ColumnDef,
  EntityTable,
  ProjectScenario,
  Relationship,
  SqlDialect,
} from '../types/database';

export interface SchemaValidationReport {
  isValid: boolean;
  tableCount: number;
  columnCount: number;
  pkCount: number;
  fkCount: number;
  relationshipCount: number;
  errors: string[];
}

export function validateScenarioSchema(scenario: ProjectScenario): SchemaValidationReport {
  const errors: string[] = [];
  const tableMap = new Map<string, EntityTable>();
  for (const t of scenario.tables) {
    tableMap.set(t.id, t);
  }

  let columnCount = 0;
  let pkCount = 0;
  let fkCount = 0;

  for (const table of scenario.tables) {
    const pks = table.columns.filter((c) => c.isPK);
    if (pks.length === 0) {
      errors.push(`جدول ${table.name} فاقد کلید اصلی (PRIMARY KEY) است.`);
    }
    pkCount += pks.length;

    for (const col of table.columns) {
      columnCount += 1;
      if (col.isFK) {
        fkCount += 1;
        if (!col.references) {
          errors.push(`ستون کلید خارجی ${table.name}.${col.name} جدول مرجع ندارد.`);
        } else {
          const target = tableMap.get(col.references.tableId);
          if (!target) {
            errors.push(`جدول مرجع ${col.references.tableName} برای ${table.name}.${col.name} یافت نشد.`);
          } else {
            const targetCol = target.columns.find((tc) => tc.name === col.references!.columnName);
            if (!targetCol || !targetCol.isPK) {
              errors.push(`ستون مرجع ${target.name}.${col.references.columnName} کلید اصلی نیست.`);
            }
          }
        }
      }
    }
  }

  for (const rel of scenario.relationships) {
    if (!tableMap.has(rel.fromTableId) || !tableMap.has(rel.toTableId)) {
      errors.push(`ارتباط ${rel.id} به جدول نامعتبر اشاره دارد.`);
    }
  }

  return {
    isValid: errors.length === 0,
    tableCount: scenario.tables.length,
    columnCount,
    pkCount,
    fkCount,
    relationshipCount: scenario.relationships.length,
    errors,
  };
}

/**
 * Topologically sorts tables so parent tables (referenced by FKs) appear before child tables.
 */
export function sortTablesTopologically(tables: EntityTable[]): EntityTable[] {
  const tableById = new Map<string, EntityTable>();
  const deps = new Map<string, Set<string>>();

  for (const t of tables) {
    tableById.set(t.id, t);
    const parentIds = new Set<string>();
    for (const c of t.columns) {
      if (c.isFK && c.references && c.references.tableId !== t.id) {
        parentIds.add(c.references.tableId);
      }
    }
    deps.set(t.id, parentIds);
  }

  const ordered: EntityTable[] = [];
  const visited = new Set<string>();
  const visiting = new Set<string>();

  function visit(id: string) {
    if (visited.has(id) || visiting.has(id)) return;
    visiting.add(id);
    const parents = deps.get(id);
    if (parents) {
      for (const pId of parents) {
        if (tableById.has(pId)) {
          visit(pId);
        }
      }
    }
    visiting.delete(id);
    visited.add(id);
    const tbl = tableById.get(id);
    if (tbl) ordered.push(tbl);
  }

  for (const t of tables) {
    visit(t.id);
  }

  return ordered;
}

function mapColumnType(col: ColumnDef, dialect: SqlDialect): string {
  if (col.isAutoIncrement) {
    if (dialect === 'tsql') return col.dataType === 'BIGINT' ? 'BIGINT IDENTITY(1,1)' : 'INT IDENTITY(1,1)';
    if (dialect === 'postgres') return col.dataType === 'BIGINT' ? 'BIGSERIAL' : 'SERIAL';
    if (dialect === 'mysql') return col.dataType === 'BIGINT' ? 'BIGINT AUTO_INCREMENT' : 'INT AUTO_INCREMENT';
  }

  switch (col.dataType) {
    case 'NVARCHAR':
      if (dialect === 'postgres') return `VARCHAR(${col.length || '100'})`;
      return `NVARCHAR(${col.length || '100'})`;
    case 'VARCHAR':
      return `VARCHAR(${col.length || '50'})`;
    case 'DECIMAL':
      return `DECIMAL(${col.length || '12,2'})`;
    case 'DATETIME':
      if (dialect === 'postgres') return 'TIMESTAMP';
      return 'DATETIME';
    case 'BIT':
      if (dialect === 'postgres') return 'BOOLEAN';
      if (dialect === 'mysql') return 'TINYINT(1)';
      return 'BIT';
    default:
      return col.dataType;
  }
}

export function generateCreateTableSql(
  table: EntityTable,
  relationships: Relationship[],
  dialect: SqlDialect
): string {
  const lines: string[] = [];
  const pkCols = table.columns.filter((c) => c.isPK).map((c) => c.name);

  for (const col of table.columns) {
    const parts: string[] = [`  ${col.name}`, mapColumnType(col, dialect)];

    if (col.nullable === false || col.isPK) {
      parts.push('NOT NULL');
    } else {
      parts.push('NULL');
    }

    if (col.unique && !col.isPK) {
      parts.push('UNIQUE');
    }

    if (col.defaultValue !== undefined) {
      let def = col.defaultValue;
      if (dialect === 'postgres' && col.dataType === 'BIT') {
        def = def === '0' ? 'FALSE' : 'TRUE';
      }
      parts.push(`DEFAULT ${def}`);
    }

    if (col.checkConstraint) {
      parts.push(`CHECK (${col.checkConstraint})`);
    }

    lines.push(parts.join(' '));
  }

  if (pkCols.length > 0) {
    lines.push(`  CONSTRAINT PK_${table.name} PRIMARY KEY (${pkCols.join(', ')})`);
  }

  for (const col of table.columns) {
    if (col.isFK && col.references) {
      const rel = relationships.find(
        (r) => r.fromTableId === table.id && r.fromColumn === col.name
      );
      const onDeleteRule = rel?.onDelete || 'NO ACTION';
      const deleteClause =
        dialect === 'mysql' && onDeleteRule === 'NO ACTION' ? 'RESTRICT' : onDeleteRule;
      lines.push(
        `  CONSTRAINT FK_${table.name}_${col.references.tableName} FOREIGN KEY (${col.name}) REFERENCES ${col.references.tableName}(${col.references.columnName}) ON DELETE ${deleteClause}`
      );
    }
  }

  return `CREATE TABLE ${table.name} (\n${lines.join(',\n')}\n);`;
}

function formatSqlLiteral(val: string | number | boolean | null, dialect: SqlDialect): string {
  if (val === null) return 'NULL';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'boolean') {
    if (dialect === 'postgres') return val ? 'TRUE' : 'FALSE';
    return val ? '1' : '0';
  }
  const escaped = val.replace(/'/g, "''");
  const hasNonAscii = /[^\u0000-\u007F]/.test(escaped);
  if (dialect === 'tsql' && hasNonAscii) {
    return `N'${escaped}'`;
  }
  return `'${escaped}'`;
}

export function generateSeedSql(scenario: ProjectScenario, dialect: SqlDialect): string {
  return scenario.seedData
    .map((block) => {
      const valueRows = block.rows
        .map(
          (row) =>
            `  (${row.map((cell) => formatSqlLiteral(cell, dialect)).join(', ')})`
        )
        .join(',\n');
      return `INSERT INTO ${block.tableName} (${block.columns.join(', ')})\nVALUES\n${valueRows};`;
    })
    .join('\n\n');
}

export function generateFullSqlScript(
  scenario: ProjectScenario,
  dialect: SqlDialect,
  options: { includeDdl?: boolean; includeSeed?: boolean; includeQueries?: boolean } = {
    includeDdl: true,
    includeSeed: true,
    includeQueries: true,
  }
): string {
  const sections: string[] = [];
  const dialectLabel =
    dialect === 'tsql'
      ? 'SQL Server (T-SQL)'
      : dialect === 'postgres'
      ? 'PostgreSQL'
      : 'MySQL 8+';

  sections.push(
    `-- ============================================================\n` +
      `-- Database Project: ${scenario.databaseName}\n` +
      `-- Title: ${scenario.title}\n` +
      `-- Dialect: ${dialectLabel}\n` +
      `-- Normal Form: ${scenario.normalFormTarget}\n` +
      `-- ============================================================`
  );

  if (options.includeDdl !== false) {
    if (dialect === 'tsql') {
      sections.push(
        `CREATE DATABASE ${scenario.databaseName};\nGO\nUSE ${scenario.databaseName};\nGO`
      );
    } else if (dialect === 'mysql') {
      sections.push(
        `CREATE DATABASE IF NOT EXISTS ${scenario.databaseName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\nUSE ${scenario.databaseName};`
      );
    } else {
      sections.push(`-- Run inside database: ${scenario.databaseName}`);
    }

    const sortedTables = sortTablesTopologically(scenario.tables);
    const ddlBlocks = sortedTables.map((t) =>
      generateCreateTableSql(t, scenario.relationships, dialect)
    );
    sections.push(ddlBlocks.join('\n\n'));
  }

  if (options.includeSeed !== false && scenario.seedData.length > 0) {
    sections.push(`-- Sample Seed Data\n${generateSeedSql(scenario, dialect)}`);
  }

  if (options.includeQueries !== false && scenario.analyticalQueries.length > 0) {
    const queryText = scenario.analyticalQueries
      .map((q) => `-- ${q.title}\n${q.sql}`)
      .join('\n\n');
    sections.push(`-- Analytical Queries\n${queryText}`);
  }

  return sections.join('\n\n');
}
