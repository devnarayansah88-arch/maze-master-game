/**
 * Offline-safe email feedback link builder for MAZE MASTER.
 * Never sends data automatically or collects hidden device telemetry.
 */

export const FEEDBACK_EMAIL = 'devnarayansah88@gmail.com';
export const FEEDBACK_SUBJECT = 'MAZE MASTER — Player Feedback';
export const GAME_VERSION = '1.0';

export interface FeedbackTemplateOptions {
  playerName?: string;
  feedback?: string;
  bugDescription?: string;
  deviceModel?: string;
  gameVersion?: string;
}

export function buildFeedbackBody(options: FeedbackTemplateOptions = {}): string {
  const playerName = options.playerName?.trim() || '';
  const feedback = options.feedback?.trim() || '';
  const bugDescription = options.bugDescription?.trim() || '';
  const deviceModel = options.deviceModel?.trim() || '';
  const version = options.gameVersion?.trim() || GAME_VERSION;

  return [
    'Hello MAZE MASTER team,',
    '',
    'I would like to share the following feedback:',
    '',
    `Player name (optional): ${playerName}`,
    `Feedback or suggestion: ${feedback}`,
    `Bug description (optional): ${bugDescription}`,
    `Device model (optional): ${deviceModel}`,
    `Game version: ${version}`,
    '',
    'Thank you!',
  ].join('\n');
}

export function buildFeedbackMailto(options: FeedbackTemplateOptions = {}): string {
  const subject = encodeURIComponent(FEEDBACK_SUBJECT);
  const body = encodeURIComponent(buildFeedbackBody(options));
  return `mailto:${FEEDBACK_EMAIL}?subject=${subject}&body=${body}`;
}
