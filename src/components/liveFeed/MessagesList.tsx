/**
 * Messages List component that displays text messages in the live feed.
 * Shows a scrollable list of messages with different styles for user's own messages
 * versus others' messages, along with sender names and timestamps.
 */
import React, { useRef, useEffect } from 'react';
import { MessagesListProps } from './types';

const MessagesList = ({ textPosts, guestId, eventStyles, formatPostTime }: MessagesListProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when new posts arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [textPosts]);

  // Base styles
  const messagesContainerStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    right: 0,
    bottom: 0,
    width: '30%',
    padding: '15px',
    overflowY: 'auto',
    backgroundColor: '#311F62', // Dark purple background
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    color: '#fff'
  };

  const headerStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 0',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
    marginBottom: '15px'
  };

  const messageStyle: React.CSSProperties = {
    padding: '10px 12px',
    borderRadius: '12px',
    maxWidth: '90%',
    wordWrap: 'break-word',
    fontSize: '13px',
    lineHeight: '1.4'
  };

  return (
    <div style={messagesContainerStyle}>
      <div style={headerStyle}>
        <h2 style={{ 
          margin: 0,
          fontSize: '1.75rem',
          fontWeight: 'bold',
          color: '#fff'
        }}>
          צ׳אט לייב
        </h2>
      </div>
      
      <div style={{ flex: 1, overflowY: 'auto', direction: 'rtl' }}> {/* Set RTL direction */}
        {textPosts.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '30px 15px',
            color: 'rgba(255, 255, 255, 0.7)',
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '8px',
            margin: '15px 0',
            fontSize: '13px'
          }}>
            !אין הודעות עדיין. היה הראשון לכתוב
          </div>
        ) : (
          textPosts.map(post => (
            <div 
              key={post.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: post.guestId === guestId ? 'flex-start' : 'flex-end', // Reversed for RTL
                marginBottom: '12px'
              }}
            >
              <div style={{
                ...messageStyle,
                backgroundColor: post.guestId === guestId ? '#FF066C' : 'rgba(255, 255, 255, 0.1)',
                color: '#fff',
                marginLeft: post.guestId === guestId ? '0' : 'auto', // Reversed for RTL
                marginRight: post.guestId === guestId ? 'auto' : '0', // Reversed for RTL
              }}>
                <div style={{ 
                  fontWeight: 'bold',
                  marginBottom: '3px',
                  fontSize: '0.85rem',
                  opacity: 0.9
                }}>
                  {post.guestName} {post.guestId === guestId && '(את/ה)'}
                </div>
                <div style={{ marginBottom: '3px' }}>{post.content}</div>
                <div style={{ 
                  fontSize: '0.7rem',
                  opacity: 0.7,
                  textAlign: 'left'
                }}>
                  {formatPostTime(post.createdAt)}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
};

export default MessagesList; 