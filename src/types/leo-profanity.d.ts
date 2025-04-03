declare module 'leo-profanity' {
  interface LeoProfanity {
    /**
     * Returns a list of bad words
     */
    list: () => string[];
    
    /**
     * Add a word to dictionary
     */
    add: (word: string | string[]) => string[];
    
    /**
     * Remove a word from dictionary
     */
    remove: (word: string | string[]) => string[];
    
    /**
     * Reset dictionary to initial state
     */
    reset: () => string[];
    
    /**
     * Clear all words in dictionary
     */
    clearList: () => boolean;
    
    /**
     * Returns true if the string contains profane language, false if not
     */
    check: (string: string) => boolean;
    
    /**
     * Replaces profane words with replacement text
     */
    clean: (string: string, replacement?: string) => string;
    
    /**
     * Load dictionary
     */
    loadDictionary: (lang?: string) => string[];
    
    /**
     * Get all available languages
     */
    getDictionary: () => string[];
  }

  const leoProfanity: LeoProfanity;
  export default leoProfanity;
} 