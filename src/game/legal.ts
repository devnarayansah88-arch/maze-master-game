/**
 * Accurate legal documents for MAZE MASTER (in-app offline modal content).
 * Mirrors docs/privacy-policy.html and docs/terms-of-service.html for GitHub Pages hosting.
 */

export const PRIVACY_POLICY_LAST_UPDATED = 'January 1, 2027';
export const TERMS_OF_SERVICE_LAST_UPDATED = 'December 31, 2026';
export const LEGAL_CONTACT_EMAIL = 'devnarayansah88@gmail.com';

export interface LegalSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export const PRIVACY_POLICY_SECTIONS: LegalSection[] = [
  {
    heading: '1. Overview',
    paragraphs: [
      'MAZE MASTER ("the Game") is a 3D strategy board game developed as an independent app. This Privacy Policy explains accurately what data stays on your device, how the offline AI learning feature works on your device, what data may be processed by third-party advertising and consent SDKs on Android, and what privacy choices you have.',
      'MAZE MASTER does not operate its own user-account server, cloud save database, or custom analytics backend.',
    ],
  },
  {
    heading: '2. Local Game Data Stored on Your Device',
    paragraphs: [
      'To save your preferences, progress, and local AI learning patterns offline, MAZE MASTER stores the following data strictly in local device storage (localStorage):',
    ],
    bullets: [
      'Settings (maze-master-settings-v1): board theme, camera view preset, sound effects, background music, legal move highlight, and shortest path guide toggles.',
      'Player Profile & Progression (maze-master-profile-v2): optional player display name (up to 18 characters), chosen avatar, XP, level, coins, total matches (totalMatches), match win/loss statistics, tournament wins (tournamentWins), win streaks, walls placed count, achievements, daily challenge completions, and rewarded match IDs.',
      'Match Replays (maze-master-replays-v2): saved local match move histories for replay playback.',
      'Tournament State (maze-master-tournament-v2): active local or AI tournament progress and round results.',
      'AI Learning Data (maze-master-ai-learning-v1): bounded, device-only gameplay pattern summaries used by the offline AI difficulty modes (see Section 3 below).',
    ],
  },
  {
    heading: '3. AI Learning Data and Gameplay Analysis',
    paragraphs: [
      'MAZE MASTER’s four AI difficulty modes (Easy, Medium, Hard, and Expert) can analyze human gameplay patterns over multiple matches to improve future AI decisions on your device.',
      'AI Learning Data is stored strictly locally on your device using local storage under the storage key "maze-master-ai-learning-v1" and is never uploaded to MAZE MASTER servers or cloud services.',
    ],
    bullets: [
      'Gameplay patterns recorded: pawn movement patterns, wall placement patterns, tactical decisions (including threat creation, missed wins, or repeated moves), zero-wall endgame tendencies, and match outcomes in AI-controlled modes. Local 2 Player moves and AI-generated moves are not recorded as human learning data.',
      'No personal identifiers: the learning module does not store player names, email addresses, avatars, or other personal identifying details in learning records.',
      'Purpose limitation: AI Learning Data is used only to improve MAZE MASTER’s local AI strategy and opponent modeling.',
      'Bounded local storage: learning records have fixed capacity limits (up to 160 recent decision snapshots, 240 deduplication keys, fixed 8×8 wall heatmaps, and bounded strategy-outcome counts with gradual rolling decay) so local storage cannot grow without limit.',
      'Independent reset control: you can reset AI Learning Data at any time using Settings → AI Learning Data → Reset. Resetting AI Learning Data deletes only the learning records (maze-master-ai-learning-v1) and does not reset your player profile, achievements, coins, replays, tournament progress, or settings.',
    ],
  },
  {
    heading: '4. Advertising & Consent SDK Data (Android App)',
    paragraphs: [
      'The Android version of MAZE MASTER integrates the Google Mobile Ads SDK (AdMob, via @capacitor-community/admob) and the Google User Messaging Platform (UMP) SDK to support voluntary rewarded video ads (for unlocking a Smart Hint) and occasional post-match interstitial ads.',
      'When the Android app requests consent information or ads, Google and its advertising partners may automatically collect and process data including:',
    ],
    bullets: [
      'Device or other identifiers, such as the Android Advertising ID.',
      'IP address and approximate location derived from IP address.',
      'App and ad interaction information (such as ad impressions, views, clicks, and reward completions).',
      'Diagnostics and performance information (such as SDK error codes and crash/latency diagnostics).',
    ],
  },
  {
    heading: '5. Network Permissions & Offline Play',
    paragraphs: [
      'The Android app includes the INTERNET and ACCESS_NETWORK_STATE permissions merged by the AdMob plugin solely for consent checks and loading advertisements. The Google Mobile Ads SDK also merges the com.google.android.gms.permission.AD_ID permission, which may allow Google Mobile Ads SDK to access the Android Advertising ID for advertising-related purposes, subject to applicable consent and SDK configuration. Core maze gameplay, local multiplayer, AI matches, offline AI learning, daily challenges, tournaments, replays, and settings work offline without requiring an internet connection.',
    ],
  },
  {
    heading: '6. Player Feedback Emails',
    paragraphs: [
      'If you tap "Send Feedback" in Settings, the app opens your own email client with an editable draft addressed to devnarayansah88@gmail.com. It may pre-fill your optional display name and the game version. MAZE MASTER never sends feedback automatically or attaches hidden telemetry.',
    ],
  },
  {
    heading: '7. Consent & Your Privacy Choices',
    paragraphs: [
      'In regions where consent is required (including the EEA, UK, and Switzerland), the Google UMP SDK may present a consent prompt before ad requests are made. When production ads are enabled, ad requests are blocked unless consent status allows them.',
    ],
    bullets: [
      'In-app Privacy Options: When required by the Google UMP SDK on Android, a "Privacy Options" button appears in Settings so you can review or update your advertising consent choices at any time.',
      'Reset AI Learning Data: You can clear learned AI gameplay patterns independently in Settings → AI Learning Data → Reset without affecting your profile, coins, achievements, replays, tournament progress, or settings.',
      'Android Advertising ID: You can reset or delete your Advertising ID in your Android device Settings under Privacy / Ads.',
      'Full Local Data Deletion: You can remove all locally saved profile, settings, replay, tournament, and AI learning data by clearing the app storage in Android Settings or uninstalling the app.',
    ],
  },
  {
    heading: '8. Data Retention, Deletion & Third-Party Policies',
    paragraphs: [
      'Local game data and AI Learning Data remain strictly on your device until you reset AI Learning Data (Settings → AI Learning Data → Reset), clear app/browser local storage, or uninstall MAZE MASTER. Because MAZE MASTER does not upload AI Learning Data to any MAZE MASTER server, there is no server-side learning data stored or requiring server-side deletion.',
      'Any data collected or processed by Google Mobile Ads / UMP is handled and retained under Google’s own privacy policies and terms (https://policies.google.com/privacy and https://policies.google.com/technologies/ads).',
    ],
  },
  {
    heading: '9. Children’s Privacy',
    paragraphs: [
      'MAZE MASTER is not directed to children under 13 (or the applicable age of digital consent in your jurisdiction) for personalized advertising. If you believe a child has provided personal information through feedback email, please contact us to request deletion.',
    ],
  },
  {
    heading: '10. Changes & Contact',
    paragraphs: [
      `This Privacy Policy may be updated when app features or SDKs change. The latest Privacy Policy update date is ${PRIVACY_POLICY_LAST_UPDATED}.`,
      `For privacy questions or requests, contact: ${LEGAL_CONTACT_EMAIL}.`,
    ],
  },
];

export const TERMS_OF_SERVICE_SECTIONS: LegalSection[] = [
  {
    heading: '1. Acceptance of Terms',
    paragraphs: [
      'By downloading, installing, or playing MAZE MASTER ("the Game"), you agree to these Terms of Service. If you do not agree, do not install or use the Game.',
    ],
  },
  {
    heading: '2. License & Intellectual Property',
    paragraphs: [
      'You are granted a limited, non-exclusive, non-transferable, revocable license to play MAZE MASTER for personal, non-commercial entertainment on compatible devices.',
      'The MAZE MASTER name, logo, source code, procedural visuals, procedural audio, and interface design remain the property of the developer, except for third-party open-source libraries, icons, and SDKs which remain the property of their respective owners under their applicable licenses.',
    ],
  },
  {
    heading: '3. Acceptable Use',
    paragraphs: ['When using MAZE MASTER, you agree not to:'],
    bullets: [
      'Modify, tamper with, or bypass game integrity or rewarded-ad verification mechanisms.',
      'Attempt to interfere with advertisement delivery or generate invalid ad impressions or clicks.',
      'Use the Game for any unlawful purpose or redistribute modified copies without permission.',
      'Send unlawful, abusive, or malicious content through the feedback contact address.',
    ],
  },
  {
    heading: '4. Virtual Items, Progress & Advertisements',
    paragraphs: [
      'XP, levels, coins, streaks, and achievements earned inside MAZE MASTER are local, non-monetary game progression values. They have no real-world cash value, cannot be sold or exchanged, and cannot be transferred between devices.',
      'The Android version may display voluntary rewarded video ads (to unlock a single Smart Hint) and occasional post-match interstitial ads when enabled and available. Ad availability depends on network conditions, consent status, and third-party ad providers.',
    ],
  },
  {
    heading: '5. Local Data & Device Storage',
    paragraphs: [
      'MAZE MASTER stores your profile, settings, replays, and active tournament locally on your device without developer-managed cloud accounts. Clearing app storage, resetting your browser/device, or uninstalling the Game may permanently remove your local progress.',
    ],
  },
  {
    heading: '6. Disclaimers & Limitation of Liability',
    paragraphs: [
      'MAZE MASTER is provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind, whether express or implied, including uninterrupted availability, error-free operation, or continuous advertisement availability.',
      'To the maximum extent permitted by applicable law, the developer shall not be liable for indirect, incidental, special, consequential, or data-loss damages arising from use of or inability to use the Game.',
    ],
  },
  {
    heading: '7. Updates & Termination',
    paragraphs: [
      'The developer may update, modify, or discontinue features of the Game or update these Terms from time to time. Continued use after updates constitutes acceptance of the revised Terms.',
    ],
  },
  {
    heading: '8. Contact Information',
    paragraphs: [
      `Last updated: ${TERMS_OF_SERVICE_LAST_UPDATED}.`,
      `Questions about these Terms may be sent to: ${LEGAL_CONTACT_EMAIL}.`,
    ],
  },
];
