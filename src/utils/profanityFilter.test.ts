import { containsProfanity, cleanText, moderateContent, detectNSFWPatterns } from './profanityFilter';

describe('Profanity Filter', () => {
  describe('containsProfanity', () => {
    test('should detect English profanity', () => {
      const text = 'This has some damn bad words';
      expect(containsProfanity(text)).toBe(true);
    });

    test('should detect Hebrew profanity', () => {
      const text = 'זו הודעה עם כמה מילים כמו זונה';
      expect(containsProfanity(text)).toBe(true);
    });

    test('should return false for clean text', () => {
      const text = 'This is a perfectly fine message';
      expect(containsProfanity(text)).toBe(false);
    });

    test('should handle mixed language content', () => {
      const text = 'This text has both English and Hebrew like חרא';
      expect(containsProfanity(text)).toBe(true);
    });
  });

  describe('cleanText', () => {
    test('should replace profanity with asterisks by default', () => {
      const text = 'This has some damn bad words';
      const cleaned = cleanText(text);
      expect(cleaned).toContain('***');
      expect(cleaned).not.toBe(text);
    });

    test('should replace Hebrew profanity with custom replacement', () => {
      const text = 'זו הודעה עם כמה מילים כמו זונה';
      const cleaned = cleanText(text, '[censored]');
      expect(cleaned).toContain('[censored]');
      expect(cleaned).not.toBe(text);
    });
  });

  describe('detectNSFWPatterns', () => {
    test('should detect NSFW URL patterns', () => {
      const text = 'Check out this site at adult-content.com';
      expect(detectNSFWPatterns(text)).toBe(true);
    });

    test('should detect NSFW keywords', () => {
      const text = 'Here is some nsfw content';
      expect(detectNSFWPatterns(text)).toBe(true);
    });

    test('should handle case-insensitive matching', () => {
      const text = 'This contains PORN references';
      expect(detectNSFWPatterns(text)).toBe(true);
    });

    test('should return false for clean text', () => {
      const text = 'This is a clean message about the weather';
      expect(detectNSFWPatterns(text)).toBe(false);
    });
  });

  describe('moderateContent', () => {
    test('should identify clean content', () => {
      const text = 'This is a nice message';
      const result = moderateContent(text);
      expect(result.isClean).toBe(true);
      expect(result.text).toBe(text);
      expect(result.containsProfanity).toBe(false);
    });

    test('should clean profane content', () => {
      const text = 'This message contains damn bad words';
      const result = moderateContent(text);
      expect(result.isClean).toBe(false);
      expect(result.text).not.toBe(text);
      expect(result.containsProfanity).toBe(true);
    });

    test('should detect NSFW patterns', () => {
      const text = 'Check out this porn site';
      const result = moderateContent(text);
      expect(result.isClean).toBe(false);
      expect(result.containsProfanity).toBe(true);
    });

    test('should respect options for not cleaning text', () => {
      const text = 'This contains a damn word';
      const result = moderateContent(text, { clean: false });
      expect(result.isClean).toBe(false);
      expect(result.text).toBe(text);
      expect(result.containsProfanity).toBe(true);
    });

    test('should use custom replacement', () => {
      const text = 'This contains a damn word';
      const result = moderateContent(text, { clean: true, replacement: '[BEEP]' });
      expect(result.text).toContain('[BEEP]');
    });
  });
}); 