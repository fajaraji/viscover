import assert from 'node:assert/strict';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const vite = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { App } = await vite.ssrLoadModule('/src/ui/app.tsx');
  const html = renderToStaticMarkup(React.createElement(App));
  for (const label of [
    'Skip to main content',
    'Main navigation',
    'New check',
    'History',
    'Products',
    'Buyer question',
    'JSON import',
    'Answer cards',
    'simulated',
    'handoffs are disabled',
  ]) {
    assert.ok(html.includes(label), `Expected initial UI to contain ${label}`);
  }
  assert.ok(!html.includes('Prepared answers'), 'The initial screen must not invent prepared evidence');

  const jsonHtml = renderToStaticMarkup(React.createElement(App, { initialMode: 'json' }));
  for (const label of [
    'Copy valid template',
    'Copy invalid fixture',
    '3-answer fictional lamp batch example',
    'lamp-example-1',
    'lamp-example-2',
    'lamp-example-3',
  ]) {
    assert.ok(jsonHtml.includes(label), `Expected JSON import UI to contain ${label}`);
  }
  console.log('GD-03 initial UI server-render smoke passed (including skip link, navigation landmarks, and 3-answer template copy controls); interactions and browser layout not exercised.');
} finally {
  await vite.close();
}
