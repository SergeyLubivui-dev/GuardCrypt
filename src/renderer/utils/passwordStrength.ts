/**
 * GuardCrypt Password Strength Analyzer
 *
 * A comprehensive client-side password strength analyzer that evaluates
 * entropy, detects common patterns, and provides actionable feedback.
 * Uses no Node.js APIs -- safe for the renderer process.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface PasswordStrength {
  /** Overall score from 0 (weakest) to 100 (strongest). */
  score: number;
  /** Human-readable label. */
  label: 'Weak' | 'Fair' | 'Strong' | 'Excellent' | 'Unbreakable';
  /** Estimated entropy in bits. */
  entropy: number;
  /** Human-readable estimated crack time. */
  crackTime: string;
  /** Crack time in seconds (may be Infinity for very strong passwords). */
  crackTimeSeconds: number;
  /** Hex color for UI display. */
  color: string;
  /** Suggestions for improving the password. */
  suggestions: string[];
}

// ---------------------------------------------------------------------------
// Common passwords (top 200 most common)
// ---------------------------------------------------------------------------

const COMMON_PASSWORDS: ReadonlySet<string> = new Set([
  'password', '123456', '12345678', 'qwerty', 'abc123', 'monkey', '1234567',
  'letmein', 'trustno1', 'dragon', 'baseball', 'iloveyou', 'master', 'sunshine',
  'ashley', 'michael', 'shadow', '123123', '654321', 'superman', 'qazwsx',
  'michael', 'football', 'password1', 'password123', 'batman', 'login',
  'admin', 'princess', 'qwerty123', '111111', 'dragon123', 'master123',
  'hello', 'charlie', 'donald', 'password1234', 'qwer1234', 'welcome',
  'welcome1', 'p@ssword', 'p@ssw0rd', 'passw0rd', 'starwars', 'access',
  'flower', 'hottie', 'loveme', 'zaq1zaq1', 'hello123', 'freedom',
  'whatever', 'qazwsx123', 'trustno1', '000000', '1qaz2wsx', 'qwerty1',
  'sunshine1', 'mustang', 'bailey', 'shadow1', 'pass123', 'buster',
  'soccer', 'hockey', 'ranger', 'thomas', 'robert', 'yankees',
  'test123', 'jordan', 'harley', 'daniel', 'george', 'andrew',
  'joshua', 'hunter', 'ginger', 'matthew', 'jennifer', 'abcdef',
  'nicole', 'jessica', 'pepper', 'summer', 'diamond', 'hannah',
  'amanda', 'orange', 'banana', 'dallas', 'austin', 'thunder',
  'taylor', 'matrix', 'merlin', 'cookie', 'coffee', 'silver',
  'peanut', 'butter', 'purple', 'scooter', 'samantha', 'sparky',
  '123456789', '1234567890', 'internet', 'computer', 'google',
  'linkedin', 'cheese', 'chicken', 'corvette', 'midnight',
  'please', 'andrea', 'carlos', 'johnny', 'bonnie', 'jasmine',
  'melissa', 'compaq', 'security', 'bigdog', 'cowboy', 'hammer',
  'falcon', 'phoenix', 'camaro', 'sexy', 'anthony', 'maxwell',
  'packers', 'raiders', 'tigers', 'dolphins', 'lakers', 'eagles',
  'nascar', 'iceman', 'jackson', 'winston', 'steelers', 'victoria',
  'buttercup', 'startrek', 'fishing', 'gandalf', 'winter', 'brandy',
  'chelsea', 'maggie', 'junior', 'marina', 'chester', 'tucker',
  'murphy', 'ginger1', 'lucky', 'spider', 'xxxxxx', 'blazer',
  'wizard', 'asshole', 'booger', 'rabbit', 'genius', 'angel',
  'james', 'jason', 'john', 'mike', 'david', 'kevin', 'love',
  'money', 'secret', 'house', 'tiger', 'qwertyuiop', 'asdfgh',
  'asdf', 'zxcvbn', 'zxcvbnm', 'letmein1', 'passpass', 'trustme',
  'jesus', 'heaven', 'killer', 'king', 'richard', 'godzilla',
  'killer123', 'mother', 'fucker', 'fuckyou', 'arsenal', 'pokemon',
  'nothing', 'forever', 'service', 'winner', 'gaming', 'princess1',
]);

// ---------------------------------------------------------------------------
// Keyboard patterns
// ---------------------------------------------------------------------------

const KEYBOARD_PATTERNS: readonly string[] = [
  'qwerty', 'qwertyuiop', 'qwert', 'asdf', 'asdfgh', 'asdfghjkl',
  'zxcvbn', 'zxcvbnm', 'qazwsx', 'qazwsxedc', '1qaz2wsx', '1q2w3e',
  '1q2w3e4r', 'zaq1', 'zaq12wsx', '!qaz@wsx', 'poiuytrewq', 'lkjhgfdsa',
  'mnbvcxz', 'plokmijn', '0987654321', '1234567890', '12345', '123456',
  '1234567', '12345678', '123456789', '0123456789', 'abcdef', 'abcdefgh',
  'abcdefghij', 'abc123', 'aabbcc', 'aabb11',
];

// ---------------------------------------------------------------------------
// Simple dictionary words for penalty checks
// ---------------------------------------------------------------------------

const DICTIONARY_WORDS: ReadonlySet<string> = new Set([
  'password', 'dragon', 'master', 'hello', 'monkey', 'shadow', 'sunshine',
  'princess', 'football', 'baseball', 'soccer', 'hockey', 'basketball',
  'letmein', 'welcome', 'mustang', 'access', 'secret', 'love', 'money',
  'summer', 'winter', 'spring', 'autumn', 'flower', 'diamond', 'silver',
  'golden', 'orange', 'banana', 'cookie', 'coffee', 'computer', 'internet',
  'cheese', 'chicken', 'freedom', 'forever', 'nothing', 'whatever', 'admin',
  'login', 'superman', 'batman', 'starwars', 'gandalf', 'pokemon',
  'phoenix', 'thunder', 'wizard', 'matrix', 'killer', 'angel', 'heaven',
  'tiger', 'falcon', 'eagle', 'lucky', 'magic', 'music', 'guitar',
  'piano', 'violin', 'family', 'friend', 'brother', 'sister', 'mother',
  'father', 'school', 'college', 'office', 'people', 'world', 'earth',
  'water', 'fire', 'light', 'dark', 'black', 'white', 'green', 'blue',
  'purple', 'yellow', 'color', 'house', 'street', 'garden', 'forest',
  'mountain', 'river', 'ocean', 'island', 'castle', 'kingdom', 'prince',
  'queen', 'knight', 'warrior', 'hunter', 'ranger', 'pirate',
]);

// ---------------------------------------------------------------------------
// Analysis helpers
// ---------------------------------------------------------------------------

/**
 * Determines the character set size based on which character classes are present.
 */
function getCharsetSize(password: string): number {
  let size = 0;
  if (/[a-z]/.test(password)) size += 26;
  if (/[A-Z]/.test(password)) size += 26;
  if (/[0-9]/.test(password)) size += 10;
  if (/[^a-zA-Z0-9]/.test(password)) size += 33;
  return size || 1; // minimum 1 to avoid log(0)
}

/**
 * Counts distinct character classes present.
 */
function countCharClasses(password: string): number {
  let classes = 0;
  if (/[a-z]/.test(password)) classes++;
  if (/[A-Z]/.test(password)) classes++;
  if (/[0-9]/.test(password)) classes++;
  if (/[^a-zA-Z0-9]/.test(password)) classes++;
  return classes;
}

/**
 * Calculates the base entropy of a password in bits.
 * entropy = log2(charsetSize ^ length) = length * log2(charsetSize)
 */
function calculateEntropy(password: string): number {
  const charsetSize = getCharsetSize(password);
  return password.length * Math.log2(charsetSize);
}

/**
 * Checks if the password contains keyboard patterns. Returns a penalty value.
 */
function checkKeyboardPatterns(password: string): number {
  const lower = password.toLowerCase();
  let penalty = 0;

  for (const pattern of KEYBOARD_PATTERNS) {
    if (lower.includes(pattern) && pattern.length >= 4) {
      penalty += 20;
      break; // only penalize once
    }
  }

  return penalty;
}

/**
 * Checks for repeated character sequences (e.g., "aaa", "111").
 * Returns the total penalty.
 */
function checkRepeatedChars(password: string): number {
  let penalty = 0;
  let i = 0;

  while (i < password.length) {
    let runLength = 1;
    while (
      i + runLength < password.length &&
      password[i + runLength] === password[i]
    ) {
      runLength++;
    }

    if (runLength >= 3) {
      penalty += 15;
    }

    i += runLength;
  }

  return penalty;
}

/**
 * Checks for sequential characters (abc, 123, cba, 321).
 * Returns the total penalty.
 */
function checkSequentialChars(password: string): number {
  let penalty = 0;

  for (let i = 0; i < password.length - 2; i++) {
    const c1 = password.charCodeAt(i);
    const c2 = password.charCodeAt(i + 1);
    const c3 = password.charCodeAt(i + 2);

    // Ascending sequence
    if (c2 === c1 + 1 && c3 === c2 + 1) {
      penalty += 10;
    }
    // Descending sequence
    if (c2 === c1 - 1 && c3 === c2 - 1) {
      penalty += 10;
    }
  }

  return Math.min(penalty, 30); // cap penalty
}

/**
 * Checks if the password contains dictionary words. Returns a penalty.
 */
function checkDictionaryWords(password: string): number {
  const lower = password.toLowerCase();
  let penalty = 0;

  for (const word of DICTIONARY_WORDS) {
    if (word.length >= 4 && lower.includes(word)) {
      penalty += 10;
      break; // only penalize once
    }
  }

  return penalty;
}

/**
 * Formats a number of seconds into a human-readable crack time string.
 */
function formatCrackTimeLocal(seconds: number): string {
  if (!isFinite(seconds) || seconds <= 0) return 'instant';
  if (seconds < 1) return 'instant';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 2592000) return `${Math.round(seconds / 86400)} days`;
  if (seconds < 31536000) return `${Math.round(seconds / 2592000)} months`;

  const years = seconds / 31536000;
  if (years < 100) return `${Math.round(years)} years`;
  if (years < 10000) return `${Math.round(years)} years`;
  if (years < 1e9) return `${Math.round(years / 100)} centuries`;
  return 'heat death of universe';
}

/**
 * Generates suggestions for improving the password.
 */
function generateSuggestions(
  password: string,
  charClasses: number,
  entropy: number,
): string[] {
  const suggestions: string[] = [];

  if (password.length < 8) {
    suggestions.push('Use at least 8 characters');
  }
  if (password.length < 12 && password.length >= 8) {
    suggestions.push('Consider using 12 or more characters');
  }
  if (password.length < 16 && password.length >= 12) {
    suggestions.push('Using 16+ characters provides excellent security');
  }

  if (!/[A-Z]/.test(password)) {
    suggestions.push('Add uppercase letters');
  }
  if (!/[a-z]/.test(password)) {
    suggestions.push('Add lowercase letters');
  }
  if (!/[0-9]/.test(password)) {
    suggestions.push('Add numbers');
  }
  if (!/[^a-zA-Z0-9]/.test(password)) {
    suggestions.push('Add special characters (!@#$%^&*)');
  }

  if (charClasses < 3) {
    suggestions.push('Mix at least 3 different character types');
  }

  if (entropy < 40) {
    suggestions.push('Your password is too predictable - try a random passphrase');
  }

  const lower = password.toLowerCase();
  for (const pattern of KEYBOARD_PATTERNS) {
    if (lower.includes(pattern) && pattern.length >= 4) {
      suggestions.push('Avoid keyboard patterns like "qwerty" or "asdf"');
      break;
    }
  }

  // Check for repeated chars
  if (/(.)\1{2,}/.test(password)) {
    suggestions.push('Avoid repeating the same character 3+ times');
  }

  return suggestions;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Performs a comprehensive analysis of password strength.
 *
 * Evaluates the password based on:
 *  - Character set diversity and entropy
 *  - Common password blacklist (top 200)
 *  - Keyboard pattern detection
 *  - Repeated character sequences
 *  - Sequential character detection
 *  - Dictionary word presence
 *
 * Assumes a GPU cluster attack rate of 10 billion guesses/second.
 *
 * @param password - The password to analyze
 * @returns A PasswordStrength object with score, label, entropy, and suggestions
 */
export function analyzePassword(password: string): PasswordStrength {
  // Empty password
  if (!password || password.length === 0) {
    return {
      score: 0,
      label: 'Weak',
      entropy: 0,
      crackTime: 'instant',
      crackTimeSeconds: 0,
      color: '#FF3D3D',
      suggestions: ['Enter a password'],
    };
  }

  // Check common passwords first (instant fail)
  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    return {
      score: 0,
      label: 'Weak',
      entropy: 0,
      crackTime: 'instant',
      crackTimeSeconds: 0,
      color: '#FF3D3D',
      suggestions: [
        'This is a commonly used password',
        'Choose something unique and unpredictable',
      ],
    };
  }

  // Calculate base entropy
  const entropy = calculateEntropy(password);
  const charClasses = countCharClasses(password);

  // Start with entropy-based score
  // Map entropy to 0-100 score:
  //   < 28 bits:  0-20   (Weak)
  //   28-50 bits: 20-40  (Fair)
  //   50-70 bits: 40-60  (Strong)
  //   70-90 bits: 60-80  (Excellent)
  //   > 90 bits:  80-100 (Unbreakable)
  let rawScore: number;
  if (entropy < 28) {
    rawScore = (entropy / 28) * 20;
  } else if (entropy < 50) {
    rawScore = 20 + ((entropy - 28) / 22) * 20;
  } else if (entropy < 70) {
    rawScore = 40 + ((entropy - 50) / 20) * 20;
  } else if (entropy < 90) {
    rawScore = 60 + ((entropy - 70) / 20) * 20;
  } else {
    rawScore = 80 + Math.min(((entropy - 90) / 40) * 20, 20);
  }

  // Bonus for mixed character types
  if (charClasses >= 3) rawScore += 5;
  if (charClasses >= 4) rawScore += 5;

  // Apply penalties
  const keyboardPenalty = checkKeyboardPatterns(password);
  const repeatedPenalty = checkRepeatedChars(password);
  const sequentialPenalty = checkSequentialChars(password);
  const dictionaryPenalty = checkDictionaryWords(password);

  rawScore -= keyboardPenalty;
  rawScore -= repeatedPenalty;
  rawScore -= sequentialPenalty;
  rawScore -= dictionaryPenalty;

  // Clamp score to 0-100
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  // Determine label and color
  let label: PasswordStrength['label'];
  let color: string;

  if (score <= 20) {
    label = 'Weak';
    color = '#FF3D3D';
  } else if (score <= 40) {
    label = 'Fair';
    color = '#FFB300';
  } else if (score <= 60) {
    label = 'Strong';
    color = '#FFD600';
  } else if (score <= 80) {
    label = 'Excellent';
    color = '#00E676';
  } else {
    label = 'Unbreakable';
    color = '#00D4FF';
  }

  // Calculate crack time
  // Assume 10 billion guesses per second (modern GPU cluster)
  const GUESSES_PER_SECOND = 10_000_000_000;
  let crackTimeSeconds: number;

  if (entropy <= 0) {
    crackTimeSeconds = 0;
  } else if (entropy >= 256) {
    crackTimeSeconds = Infinity;
  } else {
    // 2^entropy / guesses_per_second
    // Use log to avoid overflow: seconds = 2^entropy / 1e10
    // log10(seconds) = entropy * log10(2) - 10
    const log10Seconds = entropy * Math.log10(2) - Math.log10(GUESSES_PER_SECOND);

    if (log10Seconds > 30) {
      // More than 10^30 seconds -- effectively infinite
      crackTimeSeconds = Infinity;
    } else if (log10Seconds < 0) {
      crackTimeSeconds = Math.pow(10, log10Seconds);
    } else {
      crackTimeSeconds = Math.pow(10, log10Seconds);
    }
  }

  const crackTime = formatCrackTimeLocal(crackTimeSeconds);
  const suggestions = generateSuggestions(password, charClasses, entropy);

  return {
    score,
    label,
    entropy: Math.round(entropy * 100) / 100,
    crackTime,
    crackTimeSeconds,
    color,
    suggestions,
  };
}
