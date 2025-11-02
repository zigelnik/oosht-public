import LeoProfanity from 'leo-profanity';

// Initialize leo-profanity with English dictionary
const filter = LeoProfanity;

// Hebrew profanity words list
// Note: This is a very basic list and can be expanded as needed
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
  // even when followed by punctuation (e.g., "זונה!", "זונה??", etc.)
  // Punctuation characters escaped for regex: !@#$%^&*()_+-=[]{};':"|,.<>/?~`
  const punctuationChars = '!@#$%^&*()_+\\-=\\[\\]{};\':"\\\\|,.<>\\/?~\\`';
  for (const profanityWord of hebrewProfanityList) {
    // Escape special regex characters
    const escapedWord = profanityWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Match the profanity word optionally followed by any punctuation
    // Pattern: profanity word at word boundary, optionally followed by punctuation marks
    const punctuationPattern = '[' + punctuationChars + ']*';
    const pattern = new RegExp('\\b' + escapedWord + punctuationPattern + '\\b', 'i');
    
    if (pattern.test(text)) {
      return true;
    }
    
    // Also check if it appears at the start/end of text with optional punctuation
    const startPattern = new RegExp('^' + escapedWord + punctuationPattern, 'i');
    const endPattern = new RegExp(escapedWord + punctuationPattern + '$', 'i');
    
    if (startPattern.test(text) || endPattern.test(text)) {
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