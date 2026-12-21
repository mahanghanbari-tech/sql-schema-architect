import { useEffect, useMemo, useState } from 'react';
import { DATABASE_SCENARIOS } from './data/scenarios';
import {
  AppTab,
  EntityTable,
  ProjectScenario,
  Relationship,
  SqlDialect,
  StudentMeta,
} from './types/database';
import { Header } from './components/Header';
import { ScenarioOverview } from './components/ScenarioOverview';
import { DatabaseDiagram } from './components/DatabaseDiagram';
import { NormalizationView } from './components/NormalizationView';
import { SqlGeneratorView } from './components/SqlGeneratorView';
import { PdfDeliverableView } from './components/PdfDeliverableView';

const STORAGE_META_KEY = 'db_studio_student_meta_v1';
const STORAGE_CUSTOM_KEY = 'db_studio_custom_overrides_v1';

interface ScenarioOverride {
  positions: Record<string, { x: number; y: number }>;
  addedTables: EntityTable[];
  addedRelationships: Relationship[];
}

const DEFAULT_STUDENT_META: StudentMeta = {
  projectTitle: '',
  studentName: '',
  studentId: '',
  professorName: '',
  universityName: '',
  courseName: 'پایگاه داده‌ها',
  semester: 'پاییز ۱۴۰۵',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [activeScenarioId, setActiveScenarioId] = useState<string>(
    DATABASE_SCENARIOS[0].id
  );
  const [dialect, setDialect] = useState<SqlDialect>('tsql');

  const [studentMeta, setStudentMeta] = useState<StudentMeta>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_META_KEY);
      if (saved) return { ...DEFAULT_STUDENT_META, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_STUDENT_META;
  });

  const [overrides, setOverrides] = useState<Record<string, ScenarioOverride>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CUSTOM_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_META_KEY, JSON.stringify(studentMeta));
    } catch {
      // ignore storage errors
    }
  }, [studentMeta]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(overrides));
    } catch {
      // ignore storage errors
    }
  }, [overrides]);

  const baseScenario = useMemo(
    () =>
      DATABASE_SCENARIOS.find((s) => s.id === activeScenarioId) ||
      DATABASE_SCENARIOS[0],
    [activeScenarioId]
  );

  const activeScenario: ProjectScenario = useMemo(() => {
    const ov = overrides[baseScenario.id];
    if (!ov) return baseScenario;

    const mergedTables = [
      ...baseScenario.tables,
      ...(ov.addedTables || []),
    ].map((tbl) => ({
      ...tbl,
      position: ov.positions?.[tbl.id] || tbl.position,
    }));

    const mergedRelationships = [
      ...baseScenario.relationships,
      ...(ov.addedRelationships || []),
    ];

    return {
      ...baseScenario,
      tables: mergedTables,
      relationships: mergedRelationships,
    };
  }, [baseScenario, overrides]);

  const handleUpdateTablePosition = (
    tableId: string,
    pos: { x: number; y: number }
  ) => {
    setOverrides((prev) => {
      const current = prev[baseScenario.id] || {
        positions: {},
        addedTables: [],
        addedRelationships: [],
      };
      return {
        ...prev,
        [baseScenario.id]: {
          ...current,
          positions: {
            ...current.positions,
            [tableId]: pos,
          },
        },
      };
    });
  };

  const handleResetPositions = () => {
    setOverrides((prev) => {
      const current = prev[baseScenario.id];
      if (!current) return prev;
      return {
        ...prev,
        [baseScenario.id]: {
          ...current,
          positions: {},
        },
      };
    });
  };

  const handleAddCustomTable = (table: EntityTable, newRel?: Relationship) => {
    setOverrides((prev) => {
      const current = prev[baseScenario.id] || {
        positions: {},
        addedTables: [],
        addedRelationships: [],
      };
      return {
        ...prev,
        [baseScenario.id]: {
          ...current,
          addedTables: [...current.addedTables, table],
          addedRelationships: newRel
            ? [...current.addedRelationships, newRel]
            : current.addedRelationships,
        },
      };
    });
  };

  const handleHeaderPdfClick = () => {
    if (activeTab === 'pdf') {
      window.print();
    } else {
      setActiveTab('pdf');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onExportPdf={handleHeaderPdfClick}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'overview' && (
          <ScenarioOverview
            scenarios={DATABASE_SCENARIOS}
            activeScenario={activeScenario}
            onSelectScenario={(id) => {
              setActiveScenarioId(id);
            }}
            studentMeta={studentMeta}
            onUpdateStudentMeta={setStudentMeta}
            onAddCustomTable={handleAddCustomTable}
            onGoToDiagram={() => setActiveTab('diagram')}
          />
        )}

        {activeTab === 'diagram' && (
          <DatabaseDiagram
            scenario={activeScenario}
            onUpdateTablePosition={handleUpdateTablePosition}
            onResetPositions={handleResetPositions}
          />
        )}

        {activeTab === 'normalization' && (
          <NormalizationView scenario={activeScenario} />
        )}

        {activeTab === 'sql' && (
          <SqlGeneratorView
            scenario={activeScenario}
            dialect={dialect}
            onChangeDialect={setDialect}
          />
        )}

        {activeTab === 'pdf' && (
          <PdfDeliverableView
            scenario={activeScenario}
            studentMeta={studentMeta}
            dialect={dialect}
          />
        )}
      </main>

      <footer className="no-print mt-12 border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        طراحی و مستندسازی استاندارد پایگاه داده رابطه‌ای · خروجی آماده تحویل دانشگاهی (PDF، دیاگرام، SQL)
      </footer>
    </div>
  );
}
