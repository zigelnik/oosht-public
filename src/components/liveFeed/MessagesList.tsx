/**
 * Messages List component that displays text messages in the live feed.
 * Shows a scrollable list of messages with different styles for user's own messages
 * versus others' messages, along with sender names and timestamps.
 */
import React, { useRef, useEffect } from 'react';
import { MessagesListProps } from './types';
import styles from './MessagesList.module.css';

const MessagesList = ({ textPosts, guestId, eventStyles, formatPostTime }: MessagesListProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when new posts arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [textPosts]);

  return (
    <div className={styles.messagesContainer}>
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
        {textPosts.length === 0 ? (
          <div className={styles.emptyMessages}>
            !אין הודעות עדיין. היה הראשון לכתוב
          </div>
        ) : (
          textPosts.map(post => (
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
        <div ref={messagesEndRef} />
      </div>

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