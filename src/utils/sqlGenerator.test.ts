import test from 'node:test';
import assert from 'node:assert/strict';
import { DATABASE_SCENARIOS } from '../data/scenarios';
import {
  generateFullSqlScript,
  sortTablesTopologically,
  validateScenarioSchema,
} from './sqlGenerator';

test('all built-in scenarios pass schema PK and FK integrity validation', () => {
  for (const scenario of DATABASE_SCENARIOS) {
    const report = validateScenarioSchema(scenario);
    assert.equal(
      report.isValid,
      true,
      `Scenario ${scenario.id} failed validation: ${report.errors.join('; ')}`
    );
    assert.ok(report.tableCount >= 7, `Scenario ${scenario.id} should have >= 7 tables`);
    assert.ok(report.fkCount >= 5, `Scenario ${scenario.id} should have >= 5 foreign keys`);
  }
});

test('topological table sort places parent tables before child tables', () => {
  const clinic = DATABASE_SCENARIOS[0];
  const sorted = sortTablesTopologically(clinic.tables);
  const indexOf = (name: string) => sorted.findIndex((t) => t.name === name);

  assert.ok(indexOf('Specialties') < indexOf('Doctors'));
  assert.ok(indexOf('Doctors') < indexOf('Appointments'));
  assert.ok(indexOf('Patients') < indexOf('Appointments'));
  assert.ok(indexOf('Appointments') < indexOf('Prescriptions'));
  assert.ok(indexOf('Prescriptions') < indexOf('PrescriptionItems'));
  assert.ok(indexOf('Medications') < indexOf('PrescriptionItems'));
});

test('SQL generator produces dialect-specific DDL and seed statements', () => {
  const clinic = DATABASE_SCENARIOS[0];

  const tsql = generateFullSqlScript(clinic, 'tsql');
  assert.match(tsql, /INT IDENTITY\(1,1\)/);
  assert.match(tsql, /CONSTRAINT PK_Patients PRIMARY KEY/);
  assert.match(tsql, /CONSTRAINT FK_Doctors_Specialties FOREIGN KEY/);
  assert.match(tsql, /N'سارا احمدی'/);

  const pg = generateFullSqlScript(clinic, 'postgres');
  assert.match(pg, /SERIAL NOT NULL/);
  assert.match(pg, /TIMESTAMP NOT NULL/);
  assert.doesNotMatch(pg, /IDENTITY\(1,1\)/);

  const mysql = generateFullSqlScript(clinic, 'mysql');
  assert.match(mysql, /INT AUTO_INCREMENT NOT NULL/);
  assert.match(mysql, /utf8mb4_unicode_ci/);
});
