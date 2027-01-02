import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  LEGAL_CONTACT_EMAIL,
  PRIVACY_POLICY_LAST_UPDATED,
  PRIVACY_POLICY_SECTIONS,
  TERMS_OF_SERVICE_LAST_UPDATED,
  TERMS_OF_SERVICE_SECTIONS,
} from './legal';

const flattenText = (sections: typeof PRIVACY_POLICY_SECTIONS): string =>
  sections
    .flatMap((s) => [s.heading, ...s.paragraphs, ...(s.bullets ?? [])])
    .join('\n');

test('Privacy Policy accurately discloses localStorage keys, offline AI learning, Google Mobile Ads/UMP, and contact email', () => {
  const inAppText = flattenText(PRIVACY_POLICY_SECTIONS);
  const htmlPath = path.resolve(process.cwd(), 'docs/privacy-policy.html');
  assert.equal(fs.existsSync(htmlPath), true);
  const htmlText = fs.readFileSync(htmlPath, 'utf8');

  for (const required of [
    'maze-master-settings-v1',
    'maze-master-profile-v2',
    'maze-master-replays-v2',
    'maze-master-tournament-v2',
    'maze-master-ai-learning-v1',
    'AI Learning Data and Gameplay Analysis',
    'Easy, Medium, Hard, and Expert',
    'Settings → AI Learning Data → Reset',
    'never uploaded to MAZE MASTER servers or cloud services',
    'does not store player names, email addresses, avatars',
    'does not reset your player profile, achievements, coins, replays, tournament progress, or settings',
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

  // Must never falsely claim that no data is collected or promise server-side learning deletion
  assert.equal(/no data is collected/i.test(inAppText), false);
  assert.equal(/no data is collected/i.test(htmlText), false);

  // Basic HTML validity checks on docs/privacy-policy.html
  assert.ok(htmlText.startsWith('<!doctype html>'));
  assert.ok(htmlText.includes('<html lang="en">') && htmlText.includes('</html>'));
  assert.ok(htmlText.includes('<main>') && htmlText.includes('</main>'));
  assert.equal((htmlText.match(/<h2>/g) ?? []).length, PRIVACY_POLICY_SECTIONS.length);
  assert.equal((htmlText.match(/<\/h2>/g) ?? []).length, PRIVACY_POLICY_SECTIONS.length);
  assert.equal((htmlText.match(/<ul>/g) ?? []).length, (htmlText.match(/<\/ul>/g) ?? []).length);
  assert.equal((htmlText.match(/<li>/g) ?? []).length, (htmlText.match(/<\/li>/g) ?? []).length);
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

test('Privacy Policy and Terms of Service retain independent, consistent last-updated dates across in-app and docs HTML', () => {
  assert.equal(PRIVACY_POLICY_LAST_UPDATED, 'January 1, 2027');
  assert.equal(TERMS_OF_SERVICE_LAST_UPDATED, 'December 31, 2026');
  assert.notEqual(PRIVACY_POLICY_LAST_UPDATED, TERMS_OF_SERVICE_LAST_UPDATED);

  const inAppPrivacyText = flattenText(PRIVACY_POLICY_SECTIONS);
  const inAppTermsText = flattenText(TERMS_OF_SERVICE_SECTIONS);
  assert.ok(
    inAppPrivacyText.includes(`The latest Privacy Policy update date is ${PRIVACY_POLICY_LAST_UPDATED}.`),
  );
  assert.ok(inAppTermsText.includes(`Last updated: ${TERMS_OF_SERVICE_LAST_UPDATED}.`));

  const privacyHtml = fs.readFileSync(path.resolve(process.cwd(), 'docs/privacy-policy.html'), 'utf8');
  const termsHtml = fs.readFileSync(path.resolve(process.cwd(), 'docs/terms-of-service.html'), 'utf8');

  assert.ok(privacyHtml.includes(`<div class="meta">Last updated: ${PRIVACY_POLICY_LAST_UPDATED}</div>`));
  assert.ok(
    privacyHtml.includes(`The latest Privacy Policy update date is ${PRIVACY_POLICY_LAST_UPDATED}.`),
  );
  assert.ok(termsHtml.includes(`<div class="meta">Last updated: ${TERMS_OF_SERVICE_LAST_UPDATED}</div>`));
  assert.ok(termsHtml.includes(`<p>Last updated: ${TERMS_OF_SERVICE_LAST_UPDATED}.</p>`));
  assert.equal(termsHtml.includes(PRIVACY_POLICY_LAST_UPDATED), false);

  const overlaySource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/OverlayScreens.tsx'),
    'utf8',
  );
  assert.equal(overlaySource.includes('LEGAL_LAST_UPDATED'), false);
  assert.ok(overlaySource.includes('PRIVACY_POLICY_LAST_UPDATED'));
  assert.ok(overlaySource.includes('TERMS_OF_SERVICE_LAST_UPDATED'));
  assert.ok(overlaySource.includes('Last updated: {lastUpdated}'));
});
