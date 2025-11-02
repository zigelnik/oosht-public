/**
 * TreeNode Component
 * 
 * A recursive expandable tree node component for displaying hierarchical data.
 * Used for both users (with nested events) and events (with nested posts).
 * Features:
 * - Expandable/collapsible sections with proper indentation
 * - Detail information display with consistent formatting
 * - Action buttons (edit/delete) with proper protection for admin users
 * - Customizable rendering of child items through renderSubItems prop
 */
import React from 'react';
import { EntityType, User, Event, Post } from '@/pages/admin'; // Adjust path if needed

interface TreeNodeProps {
  item: User | Event;
  type: 'users' | 'events';
  level: number;
  isExpanded: boolean;
  onToggleExpand: (id: string) => void;
  onEdit: (type: EntityType, id: string) => void;
  onDelete: (type: EntityType, id: string) => void;
  isDeleting: boolean;
  isAdminUser?: boolean; // For user nodes
  formatTimestamp: (timestamp: any) => string;
  renderSubItems: (item: User | Event, level: number) => React.ReactNode;

  // Styles passed from parent
  treeNodeStyle: React.CSSProperties;
  levelStyle: (level: number) => React.CSSProperties;
  expandIconStyle: React.CSSProperties;
  editButtonStyle: React.CSSProperties;
  deleteButtonStyle: React.CSSProperties;
  getUserById?: (userId: string) => User | null; // Optional, only for top-level events
}

const TreeNode: React.FC<TreeNodeProps> = ({
  item,
  type,
  level,
  isExpanded,
  onToggleExpand,
  onEdit,
  onDelete,
  isDeleting,
  isAdminUser,
  formatTimestamp,
  renderSubItems,
  treeNodeStyle,
  levelStyle,
  expandIconStyle,
  editButtonStyle,
  deleteButtonStyle,
  getUserById,
}) => {

  const handleToggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent triggering edit/delete on parent
    onToggleExpand(item.id);
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEdit(type, item.id);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(type, item.id);
  };

  const isUserNode = type === 'users';
  const userItem = item as User;
  const eventItem = item as Event;

  const indentStyle: React.CSSProperties = {
      paddingLeft: `${level * 25}px`,
      borderLeft: level > 0 ? '1px dashed #ccc' : 'none',
  };

  const nodeLabel = isUserNode
      ? `${userItem.name || 'No Name'} (${userItem.email}) - ${userItem.role || 'No Role'}`
      : `${eventItem.name || 'Unnamed Event'} (${eventItem.date ? new Date(eventItem.date).toLocaleDateString() : 'No Date'})` + (getUserById ? ` - Owner: ${getUserById(eventItem.userId)?.name || 'Unknown'}` : '');

  const isProtected = isUserNode && isAdminUser;
  const canDelete = !isProtected; // Admin users cannot be deleted
  const canEdit = true; // Admin users can now be edited (to change their role)

  return (
    <div>
      <div
        style={{ ...treeNodeStyle, ...indentStyle }}
        onClick={handleToggleExpand} // Expand/collapse on row click
        title={isProtected ? "Admin users can be edited but not deleted" : `Click to ${isExpanded ? 'collapse' : 'expand'}`}
      >
        <div style={{ flexGrow: 1, cursor: 'pointer' }}>
          <span style={expandIconStyle} onClick={handleToggleExpand}>
            {isExpanded ? '▼' : '►'}
          </span>
          <strong>{nodeLabel}</strong>
          {isProtected && <span style={{ color: '#e74c3c', marginLeft: '10px', fontSize: '12px' }}>(Admin)</span>}
        </div>

        {/* Action Buttons */}
        <div>
          <button
            style={editButtonStyle}
            onClick={handleEditClick}
            disabled={!canEdit}
            title={isProtected ? "Edit admin user (can change role)" : "Edit"}
          >
            Edit
          </button>
          <button
            style={{
              ...deleteButtonStyle,
              ...(!canDelete ? { opacity: 0.5, cursor: 'not-allowed' } : {})
            }}
            onClick={handleDeleteClick}
            disabled={isDeleting || !canDelete}
            title={isProtected ? "Cannot delete admin users" : "Delete"}
          >
            Delete
          </button>
        </div>
      </div>

      {/* Expanded Content (Details & Sub-items) */}
      {isExpanded && (
        <div style={{ borderLeft: level > 0 ? '1px dashed #ccc' : 'none', marginLeft: `${level * 25}px` }}>
          {/* Common Details */}
          <div style={levelStyle(level + 1)}><strong>ID:</strong> {item.id}</div>
          <div style={levelStyle(level + 1)}><strong>Created At:</strong> {formatTimestamp(item.createdAt)}</div>

          {/* Type Specific Details */}
          {isUserNode ? (
             <div style={levelStyle(level + 1)}><strong>Role:</strong> {userItem.role || 'N/A'}</div>
          ) : (
            <>
                <div style={levelStyle(level + 1)}><strong>Type:</strong> {eventItem.type || 'N/A'}</div>
                <div style={levelStyle(level + 1)}><strong>Location:</strong> {eventItem.location || 'N/A'}</div>
                <div style={levelStyle(level + 1)}><strong>User ID:</strong> {eventItem.userId || 'N/A'}</div>
                <div style={levelStyle(level + 1)}><strong>Live Feed URL:</strong> {eventItem.liveFeedUrl || 'N/A'}</div>
            </>
          )}

          {/* Sub Items Section Title */}
          <div style={{ ...levelStyle(level + 1), fontWeight: 'bold', marginTop: '5px' }}>
            {isUserNode ? 'User\'s Events:' : 'Event Posts:'}
          </div>

          {/* Render Sub Items using callback */}
          {renderSubItems(item, level + 2)}
        </div>
      )}
    </div>
  );
};

export default TreeNode; 