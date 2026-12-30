import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FEEDBACK_EMAIL,
  FEEDBACK_SUBJECT,
  GAME_VERSION,
  buildFeedbackBody,
  buildFeedbackMailto,
} from './feedback';

test('feedback constants match required recipient, subject, and version', () => {
  assert.equal(FEEDBACK_EMAIL, 'devnarayansah88@gmail.com');
  assert.equal(FEEDBACK_SUBJECT, 'MAZE MASTER — Player Feedback');
  assert.equal(GAME_VERSION, '1.0');
});

test('buildFeedbackBody includes all polite editable template fields', () => {
  const body = buildFeedbackBody();
  assert.match(body, /Hello MAZE MASTER team,/);
  assert.match(body, /Player name \(optional\):/);
  assert.match(body, /Feedback or suggestion:/);
  assert.match(body, /Bug description \(optional\):/);
  assert.match(body, /Device model \(optional\):/);
  assert.match(body, /Game version: 1\.0/);
  assert.match(body, /Thank you!/);
});

test('buildFeedbackBody trims provided optional fields without adding hidden data', () => {
  const body = buildFeedbackBody({
    playerName: '  Aarav  ',
    deviceModel: '  Pixel 7  ',
    gameVersion: '1.0',
  });
  assert.match(body, /Player name \(optional\): Aarav/);
  assert.match(body, /Device model \(optional\): Pixel 7/);
  assert.doesNotMatch(body, /Mozilla|Chrome|Android\/\d|http/i);
});

test('buildFeedbackMailto produces properly URL-encoded mailto URI', () => {
  const url = buildFeedbackMailto({ playerName: 'Blue & Red' });
  assert.ok(url.startsWith('mailto:devnarayansah88@gmail.com?subject='));
  assert.ok(url.includes(`subject=${encodeURIComponent(FEEDBACK_SUBJECT)}`));
  assert.ok(url.includes(`body=${encodeURIComponent(buildFeedbackBody({ playerName: 'Blue & Red' }))}`));
  assert.equal(url.includes(' '), false);
  assert.equal(url.includes('\n'), false);
});
