/**
 * Component that renders text with emoji support using Twemoji.
 * Converts Unicode emojis to Twemoji images for consistent cross-platform rendering.
 * Properly handles RTL (right-to-left) text direction.
 */
import React, { useMemo } from 'react';
import twemoji from 'twemoji';

interface EmojiTextProps {
  text: string;
  className?: string;
}

const EmojiText: React.FC<EmojiTextProps> = ({ text, className }) => {
  const parsedContent = useMemo(() => {
    if (!text) return null;

    // Parse emojis using Twemoji with RTL-aware attributes
    const parsed = twemoji.parse(text, {
      folder: 'svg',
      ext: '.svg',
      className: 'emoji',
      size: 'svg',
      base: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/',
      attributes: () => ({
        dir: 'auto',
        'aria-hidden': 'true',
      }),
    });

    return { __html: parsed };
  }, [text]);

  if (!parsedContent) return null;

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={parsedContent}
      style={{
        wordBreak: 'break-word',
        lineHeight: '1.5',
        direction: 'rtl',
        unicodeBidi: 'embed',
      }}
    />
  );
};

export default EmojiText;

