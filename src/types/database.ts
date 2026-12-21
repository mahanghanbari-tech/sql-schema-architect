export type SqlDialect = 'tsql' | 'postgres' | 'mysql';

export type CardinalityType = '1:N' | '1:1';

export type DataTypeCategory =
  | 'INT'
  | 'BIGINT'
  | 'NVARCHAR'
  | 'VARCHAR'
  | 'DECIMAL'
  | 'DATE'
  | 'DATETIME'
  | 'BIT'
  | 'TEXT';

export interface ColumnDef {
  id: string;
  name: string;
  persianTitle: string;
  dataType: DataTypeCategory;
  length?: string; // e.g., '100', '12,2', '11'
  isPK?: boolean;
  isFK?: boolean;
  isAutoIncrement?: boolean;
  nullable?: boolean;
  unique?: boolean;
  checkConstraint?: string;
  defaultValue?: string;
  references?: {
    tableId: string;
    tableName: string;
    columnName: string;
  };
  description: string;
}

export interface EntityTable {
  id: string;
  name: string;
  persianName: string;
  category: 'اصلی' | 'مرجع' | 'میانی / رابط' | 'تراکنشی';
  description: string;
  position: { x: number; y: number };
  columns: ColumnDef[];
}

export interface Relationship {
  id: string;
  fromTableId: string;
  fromColumn: string; // FK side (Many / ∞)
  toTableId: string;
  toColumn: string; // PK side (One / 1)
  cardinality: CardinalityType;
  label: string;
  onDelete: 'CASCADE' | 'NO ACTION' | 'RESTRICT' | 'SET NULL';
}

export interface NormalizationTableExample {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface NormalizationStage {
  stage: 'UNF' | '1NF' | '2NF' | '3NF';
  title: string;
  summary: string;
  problemSolved: string;
  rulesApplied: string[];
  beforeExample?: NormalizationTableExample;
  afterExamples: NormalizationTableExample[];
}

export interface SampleSeedBlock {
  tableName: string;
  columns: string[];
  rows: (string | number | boolean | null)[][];
}

export interface AnalyticalQuery {
  id: string;
  title: string;
  purpose: string;
  sql: string;
}

export interface ProjectScenario {
  id: string;
  title: string;
  subtitle: string;
  databaseName: string;
  domain: string;
  normalFormTarget: string;
  problemStatement: string;
  realWorldJustification: string;
  businessRules: string[];
  tables: EntityTable[];
  relationships: Relationship[];
  normalizationStages: NormalizationStage[];
  seedData: SampleSeedBlock[];
  analyticalQueries: AnalyticalQuery[];
}

export interface StudentMeta {
  projectTitle: string;
  studentName: string;
  studentId: string;
  professorName: string;
  universityName: string;
  courseName: string;
  semester: string;
}

export type AppTab = 'overview' | 'diagram' | 'normalization' | 'sql' | 'pdf';
