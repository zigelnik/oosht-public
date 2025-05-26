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
    width: '40%',
    padding: '20px',
    overflowY: 'auto',
    backgroundColor: '#fff',
    borderLeft: '1px solid #e0e0e0',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  };

  const messageStyle: React.CSSProperties = {
    padding: '12px 16px',
    borderRadius: '12px',
    maxWidth: '80%',
    wordWrap: 'break-word'
  };

  return (
    <div style={messagesContainerStyle}>
      <h2 style={{ 
        margin: '0 0 20px 0',
        padding: '0 0 15px 0',
        borderBottom: '1px solid #e0e0e0',
        fontSize: '1.5rem',
        color: '#333'
      }}>
        Live Chat
      </h2>
      
      {textPosts.length === 0 ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '50px', 
          color: '#666',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          margin: '20px 0'
        }}>
          No messages yet. Be the first to post!
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {textPosts.map(post => (
            <div 
              key={post.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: post.guestId === guestId ? 'flex-end' : 'flex-start',
                marginBottom: '16px'
              }}
            >
              <div style={{ 
                fontSize: '0.85rem', 
                color: '#666',
                marginBottom: '4px',
                paddingLeft: post.guestId === guestId ? '0' : '12px',
                paddingRight: post.guestId === guestId ? '12px' : '0'
              }}>
                {post.guestName} {post.guestId === guestId && '(You)'}
              </div>
              <div style={{
                ...messageStyle,
                backgroundColor: post.guestId === guestId ? '#0084ff' : '#f0f0f0',
                color: post.guestId === guestId ? '#fff' : '#333',
                marginLeft: post.guestId === guestId ? 'auto' : '0',
                marginRight: post.guestId === guestId ? '0' : 'auto',
              }}>
                {post.content}
                <div style={{ 
                  fontSize: '0.75rem', 
                  marginTop: '4px',
                  opacity: 0.8,
                  textAlign: 'right' 
                }}>
                  {formatPostTime(post.createdAt)}
                </div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      )}
    </div>
  );
};

export default MessagesList; 