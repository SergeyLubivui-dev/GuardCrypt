/**
 * GuardCrypt Password Strength Analyzer
 *
 * Real-time password analysis providing entropy calculation, brute-force
 * time estimation, pattern detection, and actionable suggestions.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type StrengthLabel = 'Weak' | 'Fair' | 'Strong' | 'Excellent' | 'Unbreakable';

export interface PasswordStrength {
  /** Score from 0 to 100 */
  score: number;
  /** Human-readable strength label */
  label: StrengthLabel;
  /** Entropy in bits */
  entropy: number;
  /** Estimated time to brute-force */
  crackTime: string;
  /** Actionable improvement suggestions */
  suggestions: string[];
}

// ---------------------------------------------------------------------------
// Top 100 common passwords (embedded list)
// ---------------------------------------------------------------------------

const COMMON_PASSWORDS = new Set([
  'password', '123456', '12345678', 'qwerty', 'abc123', 'monkey', '1234567',
  'letmein', 'trustno1', 'dragon', 'baseball', 'iloveyou', 'master', 'sunshine',
  'ashley', 'michael', 'shadow', '123123', '654321', 'superman', 'qazwsx',
  'michael', 'football', 'password1', 'password123', '1234', '12345', '123456789',
  '1234567890', '0987654321', 'admin', 'welcome', 'login', 'princess', 'starwars',
  'solo', 'passw0rd', 'hello', 'charlie', 'donald', 'batman', 'access', 'thunder',
  'matrix', 'letmein1', 'loveme', 'whatever', 'mustang', 'trustno1', 'jordan',
  'freedom', 'pass', 'flower', 'hottie', 'robert', 'buster', 'harley', 'hockey',
  'killer', 'george', 'andrew', 'ranger', 'falcon', 'eagle', 'computer', 'pepper',
  'ginger', 'silver', 'golden', 'cookie', 'coffee', 'cheese', 'banana', 'hammer',
  'summer', 'winter', 'spring', 'autumn', 'orange', 'purple', 'diamond', 'secret',
  '111111', '222222', '333333', '444444', '555555', '666666', '777777', '888888',
  '999999', '000000', 'qwerty123', 'azerty', 'abcdef', 'zxcvbn', 'password2',
  'test', 'guest', 'changeme', 'root', 'toor', 'default', 'administrator',
]);

// ---------------------------------------------------------------------------
// Keyboard pattern detection
// ---------------------------------------------------------------------------

const KEYBOARD_ROWS = [
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
  '1234567890',
];

const KEYBOARD_SEQUENCES = [
  ...KEYBOARD_ROWS,
  ...KEYBOARD_ROWS.map((r) => r.split('').reverse().join('')),
];

function hasKeyboardPattern(password: string, minRun: number = 4): boolean {
  const lower = password.toLowerCase();
  for (const seq of KEYBOARD_SEQUENCES) {
    for (let i = 0; i <= seq.length - minRun; i++) {
      const sub = seq.substring(i, i + minRun);
      if (lower.includes(sub)) return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// Sequential / repeated character detection
// ---------------------------------------------------------------------------

function hasSequentialChars(password: string, minRun: number = 3): boolean {
  for (let i = 0; i <= password.length - minRun; i++) {
    let isAsc = true;
    let isDesc = true;
    for (let j = 1; j < minRun; j++) {
      if (password.charCodeAt(i + j) !== password.charCodeAt(i + j - 1) + 1) isAsc = false;
      if (password.charCodeAt(i + j) !== password.charCodeAt(i + j - 1) - 1) isDesc = false;
    }
    if (isAsc || isDesc) return true;
  }
  return false;
}

function hasRepeatedChars(password: string, minRun: number = 3): boolean {
  for (let i = 0; i <= password.length - minRun; i++) {
    let allSame = true;
    for (let j = 1; j < minRun; j++) {
      if (password[i + j] !== password[i]) {
        allSame = false;
        break;
      }
    }
    if (allSame) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Charset size calculation
// ---------------------------------------------------------------------------

function getCharsetSize(password: string): number {
  let size = 0;
  let hasLower = false;
  let hasUpper = false;
  let hasDigit = false;
  let hasSymbol = false;
  let hasExtended = false;

  for (const ch of password) {
    const code = ch.codePointAt(0)!;
    if (code >= 0x61 && code <= 0x7a) hasLower = true;
    else if (code >= 0x41 && code <= 0x5a) hasUpper = true;
    else if (code >= 0x30 && code <= 0x39) hasDigit = true;
    else if (code >= 0x20 && code <= 0x7e) hasSymbol = true;
    else hasExtended = true;
  }

  if (hasLower) size += 26;
  if (hasUpper) size += 26;
  if (hasDigit) size += 10;
  if (hasSymbol) size += 33; // printable ASCII symbols
  if (hasExtended) size += 128; // rough estimate for Unicode

  return Math.max(size, 1);
}

// ---------------------------------------------------------------------------
// Entropy calculation
// ---------------------------------------------------------------------------

function computeEntropy(password: string): number {
  if (password.length === 0) return 0;
  const charsetSize = getCharsetSize(password);
  return Math.log2(Math.pow(charsetSize, password.length));
}

// ---------------------------------------------------------------------------
// Crack time estimation
// ---------------------------------------------------------------------------

/**
 * Estimates brute-force crack time assuming 10 billion guesses per second
 * (modern GPU cluster for hashing).
 */
function estimateCrackTime(entropy: number): string {
  if (entropy <= 0) return 'instant';

  // 10 billion guesses/second = 10^10
  const guessesPerSecond = 1e10;
  const totalGuesses = Math.pow(2, entropy);
  // Average case: half the keyspace
  const seconds = totalGuesses / (2 * guessesPerSecond);

  if (seconds < 0.001) return 'instant';
  if (seconds < 1) return 'less than a second';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 31536000) return `${Math.round(seconds / 86400)} days`;
  if (seconds < 31536000 * 1000) return `${Math.round(seconds / 31536000)} years`;
  if (seconds < 31536000 * 1e6) return `${Math.round(seconds / (31536000 * 1000))} thousand years`;
  if (seconds < 31536000 * 1e9) return `${Math.round(seconds / (31536000 * 1e6))} million years`;
  if (seconds < 31536000 * 1e12) return `${Math.round(seconds / (31536000 * 1e9))} billion years`;
  return 'heat death of the universe';
}

// ---------------------------------------------------------------------------
// Score calculation
// ---------------------------------------------------------------------------

function computeScore(
  entropy: number,
  password: string,
  isCommon: boolean,
  hasKbPattern: boolean,
  hasSeq: boolean,
  hasRepeat: boolean,
): number {
  if (password.length === 0) return 0;
  if (isCommon) return Math.min(5, Math.round(entropy / 10));

  // Base score from entropy: 0-100 mapped from 0-128 bits
  let score = Math.min(100, Math.round((entropy / 128) * 100));

  // Penalties
  if (password.length < 8) score = Math.min(score, 30);
  if (password.length < 6) score = Math.min(score, 15);
  if (hasKbPattern) score = Math.max(0, score - 20);
  if (hasSeq) score = Math.max(0, score - 15);
  if (hasRepeat) score = Math.max(0, score - 10);

  // Bonus for length (long passwords are inherently strong)
  if (password.length >= 16) score = Math.min(100, score + 10);
  if (password.length >= 24) score = Math.min(100, score + 10);

  return Math.max(0, Math.min(100, score));
}

function scoreToLabel(score: number): StrengthLabel {
  if (score < 20) return 'Weak';
  if (score < 40) return 'Fair';
  if (score < 60) return 'Strong';
  if (score < 80) return 'Excellent';
  return 'Unbreakable';
}

// ---------------------------------------------------------------------------
// Suggestions
// ---------------------------------------------------------------------------

function generateSuggestions(
  password: string,
  entropy: number,
  isCommon: boolean,
  hasKbPattern: boolean,
  hasSeq: boolean,
  hasRepeat: boolean,
): string[] {
  const suggestions: string[] = [];

  if (password.length === 0) {
    suggestions.push('Enter a password to begin.');
    return suggestions;
  }

  if (isCommon) {
    suggestions.push('This is a commonly used password. Choose something unique.');
  }

  if (password.length < 12) {
    suggestions.push('Use at least 12 characters for adequate security.');
  }

  if (password.length < 16 && password.length >= 12) {
    suggestions.push('Consider using 16+ characters for stronger protection.');
  }

  const charsetSize = getCharsetSize(password);
  if (charsetSize <= 26) {
    suggestions.push('Add uppercase letters, numbers, and symbols.');
  } else if (charsetSize <= 36) {
    suggestions.push('Add symbols and mixed case for more entropy.');
  } else if (charsetSize <= 62) {
    suggestions.push('Adding symbols would further strengthen this password.');
  }

  if (hasKbPattern) {
    suggestions.push('Avoid keyboard patterns like "qwerty" or "asdf".');
  }

  if (hasSeq) {
    suggestions.push('Avoid sequential characters like "abc" or "123".');
  }

  if (hasRepeat) {
    suggestions.push('Avoid repeated characters like "aaa" or "111".');
  }

  if (entropy < 40) {
    suggestions.push('Consider using a passphrase: 4-6 random words separated by symbols.');
  }

  if (suggestions.length === 0 && entropy >= 80) {
    suggestions.push('Excellent password strength. Keep it safe!');
  }

  return suggestions;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Performs comprehensive real-time analysis of a password's strength.
 */
export function analyzePassword(password: string): PasswordStrength {
  const isCommon = COMMON_PASSWORDS.has(password.toLowerCase());
  const hasKbPattern = hasKeyboardPattern(password);
  const hasSeq = hasSequentialChars(password);
  const hasRepeat = hasRepeatedChars(password);

  const entropy = computeEntropy(password);
  const score = computeScore(entropy, password, isCommon, hasKbPattern, hasSeq, hasRepeat);
  const label = scoreToLabel(score);
  const crackTime = estimateCrackTime(entropy);
  const suggestions = generateSuggestions(
    password,
    entropy,
    isCommon,
    hasKbPattern,
    hasSeq,
    hasRepeat,
  );

  return { score, label, entropy, crackTime, suggestions };
}
