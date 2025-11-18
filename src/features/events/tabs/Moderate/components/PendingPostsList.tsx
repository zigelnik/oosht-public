/**
 * Pending Posts List Component
 */

import React from 'react';
import { Post } from '@/features/live-feed';
import { sectionStyle, gridContainerStyle, cardStyle, thumbnailContainerStyle, thumbnailStyle, textContentStyle, cardBodyStyle, metaInfoStyle, buttonContainerStyle, approveButtonStyle, rejectButtonStyle, badgeStyle, errorBannerStyle } from '../styles';
import { formatDate } from '../utils';

interface PendingPostsListProps {
  pendingPosts: Post[];
  isLoading: boolean;
  error: string | null;
  processing: string | null;
  onApprove: (postId: string) => void;
  onReject: (post: Post) => void;
}

export const PendingPostsList: React.FC<PendingPostsListProps> = ({
  pendingPosts,
  isLoading,
  error,
  processing,
  onApprove,
  onReject
}) => {
  return (
    <div style={sectionStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ margin: 0, fontFamily: 'Assistant, sans-serif' }}>פוסטים ממתינים לאישור</h3>
        {pendingPosts.length > 0 && (
          <span style={{
            backgroundColor: '#ffc107',
            color: '#000',
            padding: '4px 12px',
            borderRadius: '12px',
            fontSize: '14px',
            fontWeight: 'bold',
            fontFamily: 'Assistant, sans-serif'
          }}>
            {pendingPosts.length} ממתינים
          </span>
        )}
      </div>

      {error && (
        <div style={errorBannerStyle}>
          {error}
        </div>
      )}

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#999', fontFamily: 'Assistant, sans-serif' }}>
          טוען פוסטים ממתינים...
        </div>
      ) : pendingPosts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
          <p style={{ color: '#999', margin: 0, fontFamily: 'Assistant, sans-serif' }}>אין פוסטים ממתינים לאישור 🎉</p>
        </div>
      ) : (
        <div style={gridContainerStyle}>
          {pendingPosts.map(post => (
            <div key={post.id} style={cardStyle}>
              {/* Thumbnail or Text Content */}
              {post.type === 'image' && post.imageUrl ? (
                <div style={thumbnailContainerStyle}>
                  <img src={post.imageUrl} alt="Post content" style={thumbnailStyle} />
                </div>
              ) : (
                <div style={textContentStyle}>
                  {post.content || 'תוכן טקסט'}
                </div>
              )}

              {/* Card Body */}
              <div style={cardBodyStyle}>
                <div style={metaInfoStyle}>
                  <div>
                    <strong style={{ fontFamily: 'Assistant, sans-serif' }}>{post.guestName}</strong>
                    {post.uploaderType === 'VENDOR_UPLOADER' && (
                      <span style={badgeStyle}>🏢 ספק</span>
                    )}
                  </div>
                  <div style={{ fontSize: '11px', fontFamily: 'Assistant, sans-serif' }}>📅 {formatDate(post.createdAt)}</div>
                </div>

                {/* Action Buttons */}
                <div style={buttonContainerStyle}>
                  <button
                    onClick={() => onApprove(post.id)}
                    disabled={processing === post.id}
                    style={{
                      ...approveButtonStyle,
                      opacity: processing === post.id ? 0.6 : 1,
                      cursor: processing === post.id ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {processing === post.id ? '...' : '✓ אשר'}
                  </button>
                  <button
                    onClick={() => onReject(post)}
                    disabled={processing === post.id}
                    style={{
                      ...rejectButtonStyle,
                      opacity: processing === post.id ? 0.6 : 1,
                      cursor: processing === post.id ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {processing === post.id ? '...' : '✗ דחה'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

