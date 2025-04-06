/**
 * PostItem Component
 * 
 * Displays a single post with its details in a compact, readable format.
 * Features:
 * - Truncated content preview with proper formatting
 * - Color-coded status indicators (green/orange/red)
 * - Associated event information
 * - Edit and delete action buttons
 * - Accepts style overrides for different contexts (list view vs. tree view)
 */
import React from 'react';
import { EntityType, Post, Event } from '@/pages/admin'; // Adjust path if needed

interface PostItemProps {
  post: Post;
  getEventById: (eventId: string) => Event | null;
  formatTimestamp: (timestamp: any) => string;
  onEdit: (type: EntityType, id: string) => void;
  onDelete: (type: EntityType, id: string) => void;
  isDeleting: boolean;
  style?: React.CSSProperties; // Optional style override
  editButtonStyle: React.CSSProperties;
  deleteButtonStyle: React.CSSProperties;
}

const PostItem: React.FC<PostItemProps> = ({
  post,
  getEventById,
  formatTimestamp,
  onEdit,
  onDelete,
  isDeleting,
  style = {}, // Default to empty object
  editButtonStyle,
  deleteButtonStyle
}) => {

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent other click handlers if nested
    onEdit('posts', post.id);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete('posts', post.id);
  };

  const eventName = getEventById(post.eventId)?.name || 'Unknown Event';

  const statusColor = post.status === 'approved' ? '#2ecc71' // Green
                     : post.status === 'rejected' ? '#e74c3c' // Red
                     : '#f39c12'; // Orange (pending)

  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', ...style }}>
      {/* Post Content & Details */}
      <div style={{ flexGrow: 1, marginRight: '15px' }}>
        <strong>{post.guestName || 'Anonymous'}:</strong>
        <span style={{ marginLeft: '5px' }}>
            {post.content && post.content.length > 70 ? `${post.content.substring(0, 70)}...` : post.content}
        </span>
        <div style={{ marginTop: '4px' }}>
          <small style={{ color: '#555' }}>
            Event: <span style={{ fontWeight: 'bold' }}>{eventName}</span> | 
            Type: <span style={{ fontWeight: 'bold' }}>{post.type || 'text'}</span> | 
            Status: <span style={{ fontWeight: 'bold', color: statusColor }}>{post.status || 'N/A'}</span> | 
            Created: {formatTimestamp(post.createdAt)}
          </small>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ flexShrink: 0 }}>
        <button
          style={editButtonStyle}
          onClick={handleEditClick}
        >
          Edit
        </button>
        <button
          style={deleteButtonStyle}
          onClick={handleDeleteClick}
          disabled={isDeleting}
        >
          Delete
        </button>
      </div>
    </div>
  );
};

export default PostItem; 