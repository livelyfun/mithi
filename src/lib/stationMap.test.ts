import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  EXPECTED_JOURNEY_IDS,
  EXPECTED_PROJECT_IDS,
  EXPECTED_SKILL_IDS,
  findById,
  getInteractionLabel,
} from './stationMap.ts';

function extractSectionIds(source: string, marker: string, nextMarker: string | null): string[] {
  const start = source.indexOf(marker);
  assert.ok(start >= 0, `Could not find marker: ${marker}`);
  const end = nextMarker ? source.indexOf(nextMarker, start) : source.length;
  const slice = source.slice(start, end >= 0 ? end : source.length);
  return [...slice.matchAll(/\bid:\s*'([^']+)'/g)].map((m) => m[1]);
}

test('3D station IDs match portfolioData 1-to-1', () => {
  const src = fs.readFileSync(new URL('../data/portfolioData.ts', import.meta.url), 'utf8');
  const projectIds = extractSectionIds(src, 'export const PROJECTS', 'export interface JourneySlide').sort();
  assert.deepEqual(projectIds, [...EXPECTED_PROJECT_IDS].sort());

  const skillIds = extractSectionIds(src, 'export const SKILL_GROUPS', 'export interface ServiceSlide').sort();
  assert.deepEqual(skillIds, [...EXPECTED_SKILL_IDS].sort());

  const journeyIds = extractSectionIds(src, 'export const JOURNEY_SLIDES', 'export interface ShippedClientBadge').sort();
  assert.deepEqual(journeyIds, [...EXPECTED_JOURNEY_IDS].sort());
});

test('findById and getInteractionLabel resolve expected items', () => {
  const items = [
    { id: 'stockpilot', title: 'Stockpilot' },
    { id: 'ai-rag', title: 'AI & RAG' },
  ];
  assert.equal(findById(items, 'stockpilot')?.title, 'Stockpilot');
  assert.equal(findById(items, 'ai-rag')?.title, 'AI & RAG');
  assert.equal(findById(items, 'missing'), undefined);
  assert.equal(getInteractionLabel('mailbox', 'mailbox'), 'Contact Mithlesh');
  assert.equal(getInteractionLabel('parcelCV', 'cv-parcel'), 'Download CV (PDF)');
  assert.equal(getInteractionLabel('flag', 'summit-flag'), 'Let’s Build Together');
  assert.equal(getInteractionLabel('cloud', undefined), null);
});
