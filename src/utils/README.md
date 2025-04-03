# Profanity Filter Utility

This utility provides content moderation capabilities for both English and Hebrew text using the leo-profanity library.

## Features

- Detects profanity in English and Hebrew languages
- Replaces profane words with customizable replacements
- Identifies NSFW patterns and URLs
- Comprehensive API for content moderation

## Usage

### Basic Usage

```typescript
import { moderateContent } from '@/utils/profanityFilter';

// Check and clean content
const result = moderateContent("This is a message with bad words");

if (!result.isClean) {
  console.log("Message contains inappropriate content");
  console.log("Cleaned message:", result.text);
} else {
  console.log("Message is clean");
}
```

### API

#### `moderateContent(text, options)`

The main function that performs content moderation.

- `text` (string): The input text to check
- `options` (object): Configuration options
  - `clean` (boolean): Whether to clean profanity (default: `true`)
  - `replacement` (string): The string to replace profanity with (default: `'***'`)

Returns an object with:
- `isClean` (boolean): Whether the text is clean
- `text` (string): The cleaned text (or original if `clean` is `false`)
- `containsProfanity` (boolean): Whether profanity was detected

#### `containsProfanity(text)`

Checks if the provided text contains profanity.

#### `cleanText(text, replacement)`

Cleans the provided text by replacing profanity with the specified replacement.

#### `detectNSFWPatterns(text)`

Detects NSFW patterns in the provided text using regular expressions.

## Hebrew Support

The filter includes a curated list of Hebrew profanity words and can detect inappropriate content in Hebrew texts.

## Extending

To add more words to the filter, you can modify the `hebrewProfanityList` array in `profanityFilter.ts`.

To add more pattern detection, you can extend the `nsfwPatterns` array in the `detectNSFWPatterns` function. 