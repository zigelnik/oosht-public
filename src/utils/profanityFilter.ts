import LeoProfanity from 'leo-profanity';

// Initialize leo-profanity with English dictionary
const filter = LeoProfanity;

// Hebrew profanity words list
// Note: This is a comprehensive list that includes common Hebrew profanity
const hebrewProfanityList = [
  "זונה",
  "כוסית",
  "כוס",
  "תחת",
  "זין",
  "חרא",
  "חארה",
  "פאק",
  "פאקינג",
  "מזדיין",
  "להזדיין",
  "מזדיינת",
  "שרמוטה",
  "מניאק",
  "מנייאק",
  "זיין",
  "תזדיין",
  "לזיין",
  "זבל",
  "טיפש",
  "דביל",
  "מטומטם",
  "בן זונה",
  "בןזונה",
  "בת זונה",
  "בתזונה",
  "חלאה",
  "מגעיל",
  "מפגר",
  "אידיוט",
  "חמור",
  "נבל",
  "בהמה",
  "ערס",
  "מטומטמם",
  "טמבל",
  "מטומטם אחד",
  "חלאת אדם",
  "נמאסת",
  "מטונף",
  "מגעילה",
  "נבלה",
  "עקום",
  "פראייר",
  "שקרן",
  "חוצפן",
  "פח אשפה",
  "זבל אנושי",
  "סתום",
  "שתוק",
  "סמרטוט",
  "בהמתי",
  "דפוק",
  "עילג",
  "נאצי",
  "שמן",
  "כיעור",
  "טינופת",
  "בולבול",
];

// Add a custom Hebrew dictionary
filter.add(hebrewProfanityList);

// Function to check if text contains profanity (English or Hebrew)
// This function checks for profanity even when followed by punctuation or other characters
export const containsProfanity = (text: string): boolean => {
  if (!text || !text.trim()) {
    return false;
  }
  
  // First, try the standard leo-profanity check
  if (filter.check(text)) {
    return true;
  }
  
  // Normalize text: remove punctuation and special characters for checking
  // This prevents bypassing with characters like "זונה!" or "זונה??"
  // Replace common punctuation marks with spaces
  const punctuationRegex = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/g;
  const normalizedText = text
    .replace(punctuationRegex, ' ') // Replace punctuation with spaces
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .trim();
  
  // Check normalized text if it's different from original
  if (normalizedText && normalizedText !== text) {
    if (filter.check(normalizedText)) {
      return true;
    }
  }
  
  // Also check each word individually against the profanity list
  // This catches cases where profanity is mixed with other words
  const words = normalizedText.split(/\s+/).filter(word => word.length > 0);
  for (const word of words) {
    if (filter.check(word)) {
      return true;
    }
  }
  
  // Direct check against Hebrew profanity list - check if any profanity word exists
  // even when followed by punctuation or concatenated with other letters
  // Punctuation characters escaped for regex: !@#$%^&*()_+-=[]{};':"|,.<>/?~`
  const punctuationChars = '!@#$%^&*()_+\\-=\\[\\]{};\':"\\\\|,.<>\\/?~\\`';
  
  // Hebrew letters pattern (all Hebrew Unicode characters)
  const hebrewLettersPattern = '[\\u0590-\\u05FF]';
  
  for (const profanityWord of hebrewProfanityList) {
    // Escape special regex characters
    const escapedWord = profanityWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    
    // Pattern 1: Exact match with word boundaries (standard case)
    const punctuationPattern = '[' + punctuationChars + ']*';
    const exactPattern = new RegExp('\\b' + escapedWord + punctuationPattern + '\\b', 'i');
    
    if (exactPattern.test(text)) {
      return true;
    }
    
    // Pattern 2: Profanity word concatenated with Hebrew letters (prefixes/suffixes)
    // Matches: "בולבולית", "בולבולים", "בולבולך", "הבולבול", etc.
    // Requires at least one Hebrew letter before OR after the profanity word
    // This catches attempts to bypass the filter by adding letters
    const concatenatedPattern = new RegExp(
      '(' + hebrewLettersPattern + '+' + escapedWord + ')|(' + escapedWord + hebrewLettersPattern + '+)',
      'i'
    );
    
    if (concatenatedPattern.test(text)) {
      return true;
    }
    
    // Pattern 3: Profanity word at start/end with optional punctuation
    const startPattern = new RegExp('^' + escapedWord + punctuationPattern, 'i');
    const endPattern = new RegExp(escapedWord + punctuationPattern + '$', 'i');
    
    if (startPattern.test(text) || endPattern.test(text)) {
      return true;
    }
    
    // Pattern 4: Profanity word with Hebrew letters before/after and optional punctuation
    const startWithHebrewPattern = new RegExp(
      '^' + hebrewLettersPattern + '+' + escapedWord + '(' + punctuationPattern + '|' + hebrewLettersPattern + '*)?',
      'i'
    );
    const endWithHebrewPattern = new RegExp(
      '(' + punctuationPattern + '|' + hebrewLettersPattern + '*)?' + escapedWord + hebrewLettersPattern + '+' + '$',
      'i'
    );
    
    if (startWithHebrewPattern.test(text) || endWithHebrewPattern.test(text)) {
      return true;
    }
  }
  
  return false;
};

// Function to clean text of profanity
export const cleanText = (text: string, replacement = '***'): string => {
  return filter.clean(text, replacement);
};

// Function to detect specific NSFW patterns that might not be in the dictionary
export const detectNSFWPatterns = (text: string): boolean => {
  // Convert to lowercase for case-insensitive matching
  const lowerText = text.toLowerCase();

  // Regular expressions for patterns that might indicate NSFW content
  const nsfwPatterns = [
    // URL patterns for common adult sites (this list can be expanded)
    /porn/i,
    /xxx/i,
    /adult/i,
    /nsfw/i,
    /onlyfans/i,
    // Add more patterns as needed
  ];

  return nsfwPatterns.some(pattern => pattern.test(lowerText));
};

// Combined function to check and clean text
export const moderateContent = (
  text: string,
  options = { clean: true, replacement: '***' }
): { isClean: boolean; text: string; containsProfanity: boolean } => {
  // Check for profanity
  const hasProfanity = containsProfanity(text);
  
  // Check for NSFW patterns
  const hasNSFWPatterns = detectNSFWPatterns(text);
  
  // Clean the text if needed
  const moderatedText = options.clean ? cleanText(text, options.replacement) : text;

  return {
    isClean: !hasProfanity && !hasNSFWPatterns,
    text: moderatedText,
    containsProfanity: hasProfanity || hasNSFWPatterns
  };
};

// Export the filter instance for advanced use cases
export default filter; 