/**
 * Messages List component that displays text messages in the live feed.
 * Shows a scrollable list of messages with different styles for user's own messages
 * versus others' messages, along with sender names and timestamps.
 * Messages flow from top to bottom with new messages appearing at the bottom.
 * Uses react-window for virtualization to handle large message lists efficiently.
 */
import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { FixedSizeList } from 'react-window';
import { MessagesListProps } from './types';
import styles from './MessagesList.module.css';

// Memoized message row component to prevent unnecessary re-renders
const MessageRow = React.memo(({ index, style, data }: { index: number; style: React.CSSProperties; data: { posts: any[]; guestId: string; formatPostTime: (timestamp: any) => string } }) => {
  const post = data.posts[index];
  if (!post) return null;

  return (
    <div style={style}>
      <div 
        className={`${styles.messageWrapper} ${
          post.guestId === data.guestId ? styles.messageWrapperSent : styles.messageWrapperReceived
        }`}
      >
        <div className={`${styles.message} ${
          post.guestId === data.guestId ? styles.messageSent : styles.messageReceived
        }`}>
          <div className={styles.messageAuthor}>
            {post.guestName}
          </div>
          <div className={styles.messageContent}>
            {post.content}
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
  const listRef = useRef<FixedSizeList>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(600);

  // Memoize sorted posts to avoid recalculating on every render
  const sortedPosts = useMemo(() => {
    return [...textPosts].sort((a, b) => {
      const timeA = a.createdAt?.toMillis?.() || (a.createdAt as any)?.seconds * 1000 || 0;
      const timeB = b.createdAt?.toMillis?.() || (b.createdAt as any)?.seconds * 1000 || 0;
      return timeA - timeB;
    });
  }, [textPosts]);

  // Check if user is at the bottom of the chat
  const checkIfAtBottom = useCallback(({ scrollOffset }: { scrollOffset: number }) => {
    const scrollHeight = sortedPosts.length * 120; // Approximate item height
    const clientHeight = containerHeight;
    const atBottom = scrollHeight - scrollOffset - clientHeight < 100; // 100px threshold
    setIsAtBottom(atBottom);
    setShowScrollButton(!atBottom);
  }, [sortedPosts.length, containerHeight]);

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

  // Estimate item height (average message height)
  const itemHeight = 120;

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
              src="/assets/red_dot.svg" 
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
          <FixedSizeList
            ref={listRef}
            height={containerHeight}
            itemCount={sortedPosts.length}
            itemSize={itemHeight}
            width="100%"
            onScroll={checkIfAtBottom}
            itemData={listData}
          >
            {MessageRow}
          </FixedSizeList>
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
          src="/assets/oosht_logo.svg" 
          alt="Oosht Logo"
          className={styles.footerLogo}
        />
      </div>
    </div>
  );
};

export default MessagesList; 