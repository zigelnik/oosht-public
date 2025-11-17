/**
 * Messages List component that displays text messages in the live feed.
 * Shows a scrollable list of messages with different styles for user's own messages
 * versus others' messages, along with sender names and timestamps.
 * Messages flow from top to bottom with new messages appearing at the bottom.
 * Uses react-window for virtualization to handle large message lists efficiently.
 */
import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { VariableSizeList } from 'react-window';
import { MessagesListProps } from '../../../types';
import EmojiText from '../EmojiText';
import styles from './MessagesList.module.css';

// Memoized message row component to prevent unnecessary re-renders
const MessageRow = React.memo(({ index, style, data }: { index: number; style: React.CSSProperties; data: { posts: any[]; guestId: string; formatPostTime: (timestamp: any) => string } }) => {
  const post = data.posts[index];
  const rowRef = useRef<HTMLDivElement>(null);
  
  if (!post) return null;

  // Measure actual height after render for accurate sizing
  useEffect(() => {
    if (rowRef.current) {
      const height = rowRef.current.getBoundingClientRect().height;
      // Store height for future use (could be used to update item size cache)
    }
  }, [post.content]);

  return (
    <div style={{ ...style, marginBottom: 0, paddingBottom: 0 }}>
      <div 
        ref={rowRef}
        className={`${styles.messageWrapper} ${
          post.guestId === data.guestId ? styles.messageWrapperSent : styles.messageWrapperReceived
        }`}
        style={{ marginBottom: 0 }}
      >
        <div className={`${styles.message} ${
          post.guestId === data.guestId ? styles.messageSent : styles.messageReceived
        }`}>
          <div className={styles.messageAuthor}>
            {post.guestName}
          </div>
          <div className={styles.messageContent}>
            <EmojiText text={post.content} />
          </div>
          <div className={styles.messageTime}>
            {data.formatPostTime(post.createdAt)}
          </div>
        </div>
      </div>
    </div>
  );
});

MessageRow.displayName = 'MessageRow';

const MessagesList = ({ textPosts, guestId, eventStyles, formatPostTime, isChatHidden }: MessagesListProps) => {
  const listRef = useRef<VariableSizeList>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(600);
  
  // Fixed spacing constant between messages (in pixels) - ensures consistent gaps
  const MESSAGE_SPACING = 12;

  // Memoize sorted posts to avoid recalculating on every render
  const sortedPosts = useMemo(() => {
    return [...textPosts].sort((a, b) => {
      const timeA = a.createdAt?.toMillis?.() || (a.createdAt as any)?.seconds * 1000 || 0;
      const timeB = b.createdAt?.toMillis?.() || (b.createdAt as any)?.seconds * 1000 || 0;
      return timeA - timeB;
    });
  }, [textPosts]);

  // Calculate estimated height for a message based on content length
  const estimateMessageHeight = useCallback((content: string): number => {
    if (!content) return 100;
    
    // Base height for author, padding, and timestamp
    const baseHeight = 80;
    // Estimate line height (approximately 24px per line including line-height)
    const lineHeight = 24;
    // Estimate characters per line (approximately 30-35 for Hebrew/RTL)
    const charsPerLine = 32;
    // Count emojis (they take less space) - broader emoji range
    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
    const emojiCount = (content.match(emojiRegex) || []).length;
    const textLength = content.length - emojiCount;
    
    // Calculate number of lines needed
    const lines = Math.max(1, Math.ceil(textLength / charsPerLine));
    // Add extra height for emojis (they can wrap)
    const emojiLines = Math.ceil(emojiCount / 8); // Roughly 8 emojis per line
    
    return baseHeight + (lines * lineHeight) + (emojiLines * lineHeight * 0.5);
  }, []);

  // Get item size function for VariableSizeList
  // Always returns message height + fixed spacing for consistent gaps
  const getItemSize = useCallback((index: number): number => {
    const post = sortedPosts[index];
    if (!post) return 100 + MESSAGE_SPACING;
    
    // Calculate estimated height
    const estimatedHeight = estimateMessageHeight(post.content || '');
    // Always add the same fixed spacing to every message for consistency
    const totalHeight = estimatedHeight + MESSAGE_SPACING;
    
    return totalHeight;
  }, [sortedPosts, estimateMessageHeight]);

  // Reset item heights when posts change to recalculate spacing
  useEffect(() => {
    if (listRef.current) {
      listRef.current.resetAfterIndex(0, true);
    }
  }, [sortedPosts.length]);

  // Check if user is at the bottom of the chat
  const checkIfAtBottom = useCallback(({ scrollOffset }: { scrollOffset: number }) => {
    // Calculate total scroll height using getItemSize which includes spacing
    let totalHeight = 0;
    for (let i = 0; i < sortedPosts.length; i++) {
      totalHeight += getItemSize(i);
    }
    const clientHeight = containerHeight;
    const atBottom = totalHeight - scrollOffset - clientHeight < 100; // 100px threshold
    setIsAtBottom(atBottom);
    setShowScrollButton(!atBottom);
  }, [sortedPosts.length, containerHeight, getItemSize]);

  // Scroll to bottom function
  const scrollToBottom = useCallback(() => {
    if (listRef.current && sortedPosts.length > 0) {
      listRef.current.scrollToItem(sortedPosts.length - 1, 'smart');
    }
  }, [sortedPosts.length]);

  // Auto-scroll to bottom when new posts arrive (only if already at bottom)
  useEffect(() => {
    if (isAtBottom && sortedPosts.length > 0) {
      // Use requestAnimationFrame for smooth scrolling
      requestAnimationFrame(() => {
        scrollToBottom();
      });
    } else if (!isAtBottom) {
      // Show the scroll button if new messages arrive and user is not at bottom
      setShowScrollButton(true);
    }
  }, [sortedPosts.length, isAtBottom, scrollToBottom]);

  // Prepare data for virtualized list
  const listData = useMemo(() => ({
    posts: sortedPosts,
    guestId,
    formatPostTime
  }), [sortedPosts, guestId, formatPostTime]);

  // Update container height when it changes
  useEffect(() => {
    const updateHeight = () => {
      if (containerRef.current) {
        const height = containerRef.current.clientHeight - 120; // Subtract header/footer
        setContainerHeight(Math.max(400, height)); // Minimum 400px
      }
    };

    updateHeight();
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, []);

  return (
    <div 
      className={`${styles.messagesContainer} ${isChatHidden ? styles.hidden : ''}`}
      ref={containerRef}
    >
      <div className={styles.header}>
        <div style={{ 
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          width: '100%'
        }}>
          <h2 className={styles.headerTitle}>
            <img 
              src="/assets/icons/live-feed/red_dot.svg" 
              alt="Live"
              className={styles.redDot}
            />
            לייב צ׳אט
          </h2>
        </div>
      </div>
      
      <div className={styles.messagesArea}>
        {sortedPosts.length === 0 ? (
          <div className={styles.emptyMessages}>
            !אין הודעות עדיין. היה הראשון לכתוב
          </div>
        ) : (
          <VariableSizeList
            ref={listRef}
            height={containerHeight}
            itemCount={sortedPosts.length}
            itemSize={getItemSize}
            width="100%"
            onScroll={checkIfAtBottom}
            itemData={listData}
            estimatedItemSize={150}
          >
            {MessageRow}
          </VariableSizeList>
        )}
      </div>

      {/* Scroll to bottom button */}
      {showScrollButton && (
        <button 
          className={styles.scrollToBottomButton}
          onClick={scrollToBottom}
          aria-label="Scroll to bottom"
        >
          ↓
        </button>
      )}

      <div className={styles.footer}>
        <img 
          src="/assets/icons/logos/oosht_logo.svg" 
          alt="Oosht Logo"
          className={styles.footerLogo}
        />
      </div>
    </div>
  );
};

export default MessagesList;

