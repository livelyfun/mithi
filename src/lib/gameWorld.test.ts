import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORLD_STAGES,
  clampStageIndex,
  computeCharacterFacing,
  computeProgressPercent,
  filterProjects,
  getActiveStageFromScroll,
  getStageScrollTarget,
  paginateItems,
  validateContactForm,
  type ProjectItem,
} from './gameWorld';

test('stage index clamping stays within valid world boundaries', () => {
  assert.equal(clampStageIndex(-3), 0);
  assert.equal(clampStageIndex(2), 2);
  assert.equal(clampStageIndex(99), WORLD_STAGES.length - 1);
});

test('scroll targets and active stage calculation align cleanly', () => {
  assert.equal(getStageScrollTarget(0, 1440), 0);
  assert.equal(getStageScrollTarget(3, 1440), 4320);
  assert.equal(getActiveStageFromScroll(0, 1440), 0);
  assert.equal(getActiveStageFromScroll(1440, 1440), 1);
  assert.equal(getActiveStageFromScroll(2950, 1440), 2);
  assert.equal(getActiveStageFromScroll(7200, 1440), 5);
});

test('HUD progress percent scales from base level to 100%', () => {
  assert.equal(computeProgressPercent(0, 7200, 6), 17);
  assert.equal(computeProgressPercent(3600, 7200, 6), 59);
  assert.equal(computeProgressPercent(7200, 7200, 6), 100);
  assert.equal(computeProgressPercent(-50, 7200, 6), 17);
  assert.equal(computeProgressPercent(9999, 7200, 6), 100);
});

test('character facing reacts to horizontal direction and preserves idle facing', () => {
  assert.equal(computeCharacterFacing(12, 'left'), 'right');
  assert.equal(computeCharacterFacing(-8, 'right'), 'left');
  assert.equal(computeCharacterFacing(0.2, 'left'), 'left');
});

test('project pagination slices items and clamps out-of-range pages', () => {
  const list = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const p0 = paginateItems(list, 0, 3);
  assert.deepEqual(p0.items, ['a', 'b', 'c']);
  assert.equal(p0.totalPages, 3);
  assert.equal(p0.currentPage, 0);

  const p2 = paginateItems(list, 2, 3);
  assert.deepEqual(p2.items, ['g']);
  assert.equal(p2.currentPage, 2);

  const overflow = paginateItems(list, 10, 3);
  assert.equal(overflow.currentPage, 2);
  assert.deepEqual(overflow.items, ['g']);
});

test('project category filtering returns matching subset or full set', () => {
  const sample: ProjectItem[] = [
    {
      id: '1',
      title: 'Release Guardian',
      tagline: 'Monitoring',
      description: 'desc',
      category: 'systems',
      categoryLabel: 'Backend & Systems',
      imageKey: 'release-guardian',
      imageAlt: 'alt',
      tags: ['Python'],
      fullStack: ['Python'],
      links: [],
    },
    {
      id: '2',
      title: 'MPM Services',
      tagline: 'Website',
      description: 'desc',
      category: 'client',
      categoryLabel: 'Client Sites',
      imageKey: 'mpm-services',
      imageAlt: 'alt',
      tags: ['Next.js'],
      fullStack: ['Next.js'],
      links: [],
    },
  ];
  assert.equal(filterProjects(sample, 'all').length, 2);
  assert.equal(filterProjects(sample, 'systems').length, 1);
  assert.equal(filterProjects(sample, 'client')[0].id, '2');
  assert.equal(filterProjects(sample, 'ai-fullstack').length, 0);
});

test('contact form validation rejects empty or invalid inputs and accepts valid data', () => {
  const empty = validateContactForm({ name: '', email: '', message: '' });
  assert.equal(empty.isValid, false);
  assert.ok(empty.errors.name);
  assert.ok(empty.errors.email);
  assert.ok(empty.errors.message);

  const badEmail = validateContactForm({
    name: 'Aarav',
    email: 'not-an-email',
    message: 'Looking to collaborate on a Next.js project.',
  });
  assert.equal(badEmail.isValid, false);
  assert.ok(badEmail.errors.email);
  assert.equal(badEmail.errors.name, undefined);

  const valid = validateContactForm({
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
    message: 'Hi Mithlesh, would love to discuss a backend engineering role.',
  });
  assert.equal(valid.isValid, true);
  assert.deepEqual(valid.errors, {});
});
