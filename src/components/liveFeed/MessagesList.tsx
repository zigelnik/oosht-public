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
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    height: '400px',
    padding: '15px',
    overflowY: 'auto',
    marginBottom: '20px',
    backgroundColor: '#fff'
  };

  return (
    <div style={messagesContainerStyle}>
      {textPosts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '50px', color: '#666' }}>
          No messages yet. Be the first to post!
        </div>
      ) : (
        textPosts.map(post => (
          <div 
            key={post.id}
            style={{
              ...(post.guestId === guestId ? eventStyles.userMessageStyle : eventStyles.otherMessageStyle),
              marginLeft: post.guestId === guestId ? 'auto' : '0',
              marginRight: post.guestId === guestId ? '0' : 'auto'
            }}
          >
            <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>
              {post.guestName} {post.guestId === guestId && '(You)'}
            </div>
            <div>{post.content}</div>
            <div style={{ fontSize: '12px', color: '#888', marginTop: '5px', textAlign: 'right' }}>
              {formatPostTime(post.createdAt)}
            </div>
          </div>
        ))
      )}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessagesList; 