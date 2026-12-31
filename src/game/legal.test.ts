import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  LEGAL_CONTACT_EMAIL,
  PRIVACY_POLICY_SECTIONS,
  TERMS_OF_SERVICE_SECTIONS,
} from './legal';

const flattenText = (sections: typeof PRIVACY_POLICY_SECTIONS): string =>
  sections
    .flatMap((s) => [s.heading, ...s.paragraphs, ...(s.bullets ?? [])])
    .join('\n');

test('Privacy Policy accurately discloses localStorage keys, Google Mobile Ads/UMP, and contact email', () => {
  const inAppText = flattenText(PRIVACY_POLICY_SECTIONS);
  const htmlPath = path.resolve(process.cwd(), 'docs/privacy-policy.html');
  assert.equal(fs.existsSync(htmlPath), true);
  const htmlText = fs.readFileSync(htmlPath, 'utf8');

  for (const required of [
    'maze-master-settings-v1',
    'maze-master-profile-v2',
    'maze-master-replays-v2',
    'maze-master-tournament-v2',
    'Google Mobile Ads',
    'User Messaging Platform',
    'Advertising ID',
    'Privacy Options',
    'INTERNET',
    'ACCESS_NETWORK_STATE',
    LEGAL_CONTACT_EMAIL,
    'https://policies.google.com/privacy',
  ]) {
    assert.ok(inAppText.includes(required), `In-app Privacy Policy missing: ${required}`);
    assert.ok(htmlText.includes(required), `docs/privacy-policy.html missing: ${required}`);
  }

  // Must never falsely claim that no data is collected
  assert.equal(/no data is collected/i.test(inAppText), false);
  assert.equal(/no data is collected/i.test(htmlText), false);
});

test('Terms of Service includes IP, acceptable use, disclaimers, and contact email', () => {
  const inAppText = flattenText(TERMS_OF_SERVICE_SECTIONS);
  const htmlPath = path.resolve(process.cwd(), 'docs/terms-of-service.html');
  assert.equal(fs.existsSync(htmlPath), true);
  const htmlText = fs.readFileSync(htmlPath, 'utf8');

  for (const required of [
    'Intellectual Property',
    'Acceptable Use',
    'AS IS',
    'Disclaimers',
    LEGAL_CONTACT_EMAIL,
  ]) {
    assert.ok(inAppText.includes(required), `In-app Terms missing: ${required}`);
    assert.ok(htmlText.includes(required), `docs/terms-of-service.html missing: ${required}`);
  }
});

test('GitHub Pages docs directory links to both legal documents without inventing a hosted URL', () => {
  const indexPath = path.resolve(process.cwd(), 'docs/index.html');
  assert.equal(fs.existsSync(indexPath), true);
  const indexHtml = fs.readFileSync(indexPath, 'utf8');
  assert.ok(indexHtml.includes('./privacy-policy.html'));
  assert.ok(indexHtml.includes('./terms-of-service.html'));
});
