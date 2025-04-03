import LeoProfanity from 'leo-profanity';

// Initialize leo-profanity with English dictionary
const filter = LeoProfanity;

// Hebrew profanity words list
// Note: This is a very basic list and can be expanded as needed
const hebrewProfanityList = [
  'זונה',
  'כוסית',
  'כוס',
  'תחת',
  'זין',
  'חרא',
  'חארה',
  'פאק',
  'פאקינג',
  'מזדיין',
  'להזדיין',
  'מזדיינת',
  'שרמוטה',
  'מניאק',
  'מנייאק',
  'זיין',
  'תזדיין',
  'לזיין',
  'זבל',
  'טיפש',
  'דביל',
  'מטומטם',
  'בן זונה',
  'בןזונה',
  'בת זונה',
  'בתזונה',
];

// Add a custom Hebrew dictionary
filter.add(hebrewProfanityList);

// Function to check if text contains profanity (English or Hebrew)
export const containsProfanity = (text: string): boolean => {
  return filter.check(text);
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