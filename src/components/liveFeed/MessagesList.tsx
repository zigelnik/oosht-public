/**
 * Messages List component that displays text messages in the live feed.
 * Shows a scrollable list of messages with different styles for user's own messages
 * versus others' messages, along with sender names and timestamps.
 */
import React, { useRef, useEffect } from 'react';
import { MessagesListProps } from './types';
import Image from 'next/image';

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
    backgroundColor: '#fff',
    display: 'flex',
    flexDirection: 'column',
    color: '#000'
  };

  const headerStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '15px 20px',
    backgroundColor: '#311F62',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
    boxShadow: '0 6px 15px rgba(0, 0, 0, 0.15)',
    position: 'relative',
    zIndex: 1
  };

  const footerStyle: React.CSSProperties = {
    backgroundColor: '#311F62',
    padding: '10px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center'
  };

  const messageStyle: React.CSSProperties = {
    padding: '12px 16px',
    borderRadius: '16px',
    maxWidth: '75%',
    wordWrap: 'break-word',
    fontSize: '13px',
    lineHeight: '1.4',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
    position: 'relative'
  };

  const messagesAreaStyle: React.CSSProperties = {
    flex: 1,
    overflowY: 'auto',
    direction: 'rtl',
    padding: '15px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  };

  return (
    <div style={messagesContainerStyle}>
      <div style={headerStyle}>
        <div style={{ 
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          width: '100%'
        }}>
          <h2 style={{ 
            margin: 0,
            fontSize: '1.75rem',
            fontWeight: 'bold',
            color: '#fff',
            flex: 1,
            textAlign: 'right'
          }}>
            לייב צ׳אט
          </h2>
        </div>
      </div>
      
      <div style={messagesAreaStyle}>
        {textPosts.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '30px 15px',
            color: '#666',
            backgroundColor: 'rgba(0, 0, 0, 0.05)',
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
                alignItems: post.guestId === guestId ? 'flex-start' : 'flex-end',
                marginBottom: '12px'
              }}
            >
              <div style={{
                ...messageStyle,
                backgroundColor: post.guestId === guestId ? '#FF066C' : '#F0F0F0',
                color: post.guestId === guestId ? '#fff' : '#000',
                marginLeft: post.guestId === guestId ? '0' : 'auto',
                marginRight: post.guestId === guestId ? 'auto' : '0',
              }}>
                <div style={{ 
                  fontWeight: '600',
                  marginBottom: '4px',
                  fontSize: '0.9rem',
                  letterSpacing: '0.3px',
                  color: post.guestId === guestId ? '#fff' : '#311F62',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  {post.guestName}
                  {post.guestId === guestId && (
                    <span style={{
                      fontSize: '0.75rem',
                      backgroundColor: post.guestId === guestId ? 'rgba(255, 255, 255, 0.2)' : '#311F62',
                      padding: '2px 6px',
                      borderRadius: '12px',
                      color: '#fff'
                    }}>
                      את/ה
                    </span>
                  )}
                </div>
                <div style={{ 
                  marginBottom: '4px',
                  lineHeight: '1.5'
                }}>{post.content}</div>
                <div style={{ 
                  fontSize: '0.75rem',
                  opacity: 0.8,
                  textAlign: 'left',
                  marginTop: '4px'
                }}>
                  {formatPostTime(post.createdAt)}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <div style={footerStyle}>
        <img 
          src="/assets/oosht_logo.svg" 
          alt="Oosht Logo"
          style={{
            height: '30px',
            width: 'auto'
          }}
        />
      </div>
    </div>
  );
};

export default MessagesList; 