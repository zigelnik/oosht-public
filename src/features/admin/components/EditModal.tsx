/**
 * EditModal Component
 * 
 * A reusable modal dialog that renders different forms based on the entity type being edited.
 * Handles user, event, and post editing with entity-specific form fields.
 * Manages its own styling and UI state, while delegating data changes to parent handlers.
 */
import React from 'react';
import { EntityType, User, Event, Post } from '@/pages/admin'; // Assuming types are exported from admin.tsx

interface EditModalProps {
  isOpen: boolean;
  entity: { type: EntityType, id: string } | null;
  formData: any;
  onFormChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  isSaving: boolean;
}

const EditModal: React.FC<EditModalProps> = ({
  isOpen,
  entity,
  formData,
  onFormChange,
  onSubmit,
  onCancel,
  isSaving
}) => {

  if (!isOpen || !entity) return null;

  const { type } = entity;

  // --- Styles --- (Consider moving to a separate CSS file or styled-components)
  const modalStyle: React.CSSProperties = {
    display: isOpen ? 'block' : 'none',
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 1000,
    overflowY: 'auto' // Allow scrolling if content is long
  };

  const modalContentStyle: React.CSSProperties = {
    backgroundColor: 'white',
    margin: '10% auto',
    padding: '30px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    width: '90%',
    maxWidth: '600px',
    position: 'relative'
  };

  const closeButtonStyle: React.CSSProperties = {
      position: 'absolute',
      top: '10px',
      right: '15px',
      background: 'transparent',
      border: 'none',
      fontSize: '24px',
      cursor: 'pointer',
      color: '#aaa'
  }

  const formGroupStyle: React.CSSProperties = {
    marginBottom: '20px'
  };

  const labelStyle: React.CSSProperties = {
      display: 'block',
      marginBottom: '5px',
      fontWeight: 'bold',
      fontSize: '14px'
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px',
    border: '1px solid #ccc',
    borderRadius: '4px',
    boxSizing: 'border-box'
  };

  const textareaStyle: React.CSSProperties = {
      ...inputStyle,
      minHeight: '100px',
      resize: 'vertical'
  }

  const buttonGroupStyle: React.CSSProperties = {
      marginTop: '30px',
      display: 'flex',
      justifyContent: 'flex-end',
      gap: '10px'
  }

  const baseButtonStyle: React.CSSProperties = {
    padding: '10px 20px',
    borderRadius: '4px',
    cursor: 'pointer',
    border: 'none',
    fontSize: '14px',
    fontWeight: 'bold'
  };

  const submitButtonStyle: React.CSSProperties = {
    ...baseButtonStyle,
    backgroundColor: '#4CAF50',
    color: 'white'
  };

  const cancelButtonStyle: React.CSSProperties = {
    ...baseButtonStyle,
    backgroundColor: '#ccc',
    color: '#333'
  };

  // --- Form Rendering Logic ---
  const renderFormContent = () => {
    switch (type) {
      case 'users':
        return (
          <>
            <div style={formGroupStyle}>
              <label htmlFor="name" style={labelStyle}>Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name || ''}
                onChange={onFormChange}
                style={inputStyle}
              />
            </div>

            <div style={formGroupStyle}>
              <label htmlFor="email" style={labelStyle}>Email (Read Only)</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email || ''}
                style={{...inputStyle, backgroundColor: '#eee'}}
                readOnly
              />
            </div>

            <div style={formGroupStyle}>
              <label htmlFor="role" style={labelStyle}>Role</label>
              <select
                id="role"
                name="role"
                value={formData.role || ''}
                onChange={onFormChange}
                style={inputStyle}
              >
                <option value="user">User</option>
                <option value="eventManager">Event Manager</option>
                {/* Only show Admin option if the user is already an admin? Or restrict role changes more tightly in rules/logic */}
                <option value="admin">Admin</option>
              </select>
            </div>
          </>
        );

      case 'events':
        return (
          <>
            <div style={formGroupStyle}>
              <label htmlFor="name" style={labelStyle}>Event Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name || ''}
                onChange={onFormChange}
                style={inputStyle}
              />
            </div>

            <div style={formGroupStyle}>
              <label htmlFor="date" style={labelStyle}>Date</label>
              <input
                type="date"
                id="date"
                name="date"
                value={formData.date || ''}
                onChange={onFormChange}
                style={inputStyle}
              />
            </div>

            <div style={formGroupStyle}>
              <label htmlFor="type" style={labelStyle}>Type</label>
              <select
                id="type"
                name="type"
                value={formData.type || ''}
                onChange={onFormChange}
                style={inputStyle}
              >
                <option value="Wedding">Wedding</option>
                <option value="Birthday">Birthday</option>
                <option value="Conference">Conference</option>
                <option value="Corporate">Corporate</option>
                <option value="Party">Party</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div style={formGroupStyle}>
              <label htmlFor="location" style={labelStyle}>Location</label>
              <input
                type="text"
                id="location"
                name="location"
                value={formData.location || ''}
                onChange={onFormChange}
                style={inputStyle}
              />
            </div>

            <div style={formGroupStyle}>
              <label htmlFor="liveFeedUrl" style={labelStyle}>Live Feed URL</label>
              <input
                type="text"
                id="liveFeedUrl"
                name="liveFeedUrl"
                value={formData.liveFeedUrl || ''}
                onChange={onFormChange}
                style={inputStyle}
              />
            </div>

            <div style={formGroupStyle}>
              <label style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  id="isManuallyUnlocked"
                  name="isManuallyUnlocked"
                  checked={formData.isManuallyUnlocked || false}
                  onChange={(e) => {
                    const syntheticEvent = {
                      target: {
                        name: 'isManuallyUnlocked',
                        value: e.target.checked,
                        type: 'checkbox',
                        checked: e.target.checked
                      }
                    } as unknown as React.ChangeEvent<HTMLInputElement>;
                    onFormChange(syntheticEvent);
                  }}
                  style={{ width: 'auto', margin: 0, cursor: 'pointer' }}
                />
                Manually Unlock Event (bypasses automatic 24-hour lock)
              </label>
              <small style={{ color: '#666', fontSize: '12px', marginTop: '5px', display: 'block' }}>
                When checked, guests can upload photos even after 24 hours from the event date.
              </small>
            </div>
          </>
        );

      case 'posts':
        return (
          <>
            <div style={formGroupStyle}>
              <label htmlFor="content" style={labelStyle}>Content</label>
              <textarea
                id="content"
                name="content"
                value={formData.content || ''}
                onChange={onFormChange}
                style={textareaStyle}
              />
            </div>

            <div style={formGroupStyle}>
              <label htmlFor="guestName" style={labelStyle}>Guest Name</label>
              <input
                type="text"
                id="guestName"
                name="guestName"
                value={formData.guestName || ''}
                onChange={onFormChange}
                style={inputStyle}
              />
            </div>

            <div style={formGroupStyle}>
              <label htmlFor="type" style={labelStyle}>Post Type</label>
              <select
                id="type"
                name="type"
                value={formData.type || 'text'} // Default to text if missing
                onChange={onFormChange}
                style={inputStyle}
              >
                <option value="text">Text</option>
                <option value="image">Image</option>
                <option value="video">Video</option>
              </select>
            </div>

            <div style={formGroupStyle}>
              <label htmlFor="status" style={labelStyle}>Status</label>
              <select
                id="status"
                name="status"
                value={formData.status || 'approved'} // Default to approved if missing
                onChange={onFormChange}
                style={inputStyle}
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </>
        );
      default:
        return <div>Invalid entity type for editing.</div>;
    }
  };

  return (
    <div style={modalStyle} onClick={onCancel}> {/* Close on backdrop click */}
      <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}> {/* Prevent closing when clicking inside content */}
        <button style={closeButtonStyle} onClick={onCancel}>&times;</button>
        <h2 style={{ marginTop: 0, marginBottom: '25px', borderBottom: '1px solid #eee', paddingBottom: '10px' }}>
            Edit {type.charAt(0).toUpperCase() + type.slice(1, -1)} {/* Capitalize and singularize */}
        </h2>
        <form onSubmit={onSubmit}>
          {renderFormContent()}
          <div style={buttonGroupStyle}>
            <button
              type="button"
              onClick={onCancel}
              style={cancelButtonStyle}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              style={submitButtonStyle}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditModal; 