import test from 'node:test';
import assert from 'node:assert/strict';
import { filterProjects, validateContactForm } from './portfolio.ts';
import type { ProjectItem } from '../data/types.ts';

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
