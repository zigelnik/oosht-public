/**
 * Messages List component that displays text messages in the live feed.
 * Shows a scrollable list of messages with different styles for user's own messages
 * versus others' messages, along with sender names and timestamps.
 * Messages flow from top to bottom with new messages appearing at the bottom.
 */
import React, { useRef, useEffect, useState } from 'react';
import { MessagesListProps } from './types';
import styles from './MessagesList.module.css';

const MessagesList = ({ textPosts, guestId, eventStyles, formatPostTime, isChatHidden }: MessagesListProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesAreaRef = useRef<HTMLDivElement>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);

  // Check if user is at the bottom of the chat
  const checkIfAtBottom = () => {
    if (messagesAreaRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = messagesAreaRef.current;
      const atBottom = scrollHeight - scrollTop - clientHeight < 100; // 100px threshold
      setIsAtBottom(atBottom);
      setShowScrollButton(!atBottom);
    }
  };

  // Scroll to bottom function
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Auto-scroll to bottom when new posts arrive (only if already at bottom)
  useEffect(() => {
    if (isAtBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else {
      // Show the scroll button if new messages arrive and user is not at bottom
      setShowScrollButton(true);
    }
  }, [textPosts, isAtBottom]);

  // Sort messages by creation time (oldest first, newest last)
  const sortedPosts = [...textPosts].sort((a, b) => {
    const timeA = a.createdAt?.seconds || 0;
    const timeB = b.createdAt?.seconds || 0;
    return timeA - timeB;
  });

  return (
    <div className={`${styles.messagesContainer} ${isChatHidden ? styles.hidden : ''}`}>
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
      
      <div 
        className={styles.messagesArea} 
        ref={messagesAreaRef}
        onScroll={checkIfAtBottom}
      >
        {sortedPosts.length === 0 ? (
          <div className={styles.emptyMessages}>
            !אין הודעות עדיין. היה הראשון לכתוב
          </div>
        ) : (
          sortedPosts.map(post => (
            <div 
              key={post.id}
              className={`${styles.messageWrapper} ${
                post.guestId === guestId ? styles.messageWrapperSent : styles.messageWrapperReceived
              }`}
            >
              <div className={`${styles.message} ${
                post.guestId === guestId ? styles.messageSent : styles.messageReceived
              }`}>
                <div className={styles.messageAuthor}>
                  {post.guestName}
                </div>
                <div className={styles.messageContent}>
                  {post.content}
                </div>
                <div className={styles.messageTime}>
                  {formatPostTime(post.createdAt)}
                </div>
              </div>
            </div>
          ))
        )}
        {/* This div ensures auto-scroll to the bottom for new messages */}
        <div ref={messagesEndRef} />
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