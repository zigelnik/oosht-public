/**
 * Confirmation Modals Component
 */

import React from 'react';
import { Post } from '@/features/live-feed';

interface ConfirmationModalsProps {
  photoToDelete: Post | null;
  photoToHide: Post | null;
  isDeleting: boolean;
  isTogglingHide: boolean;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
  onConfirmToggleHide: () => void;
  onCancelToggleHide: () => void;
}

export const ConfirmationModals: React.FC<ConfirmationModalsProps> = ({
  photoToDelete,
  photoToHide,
  isDeleting,
  isTogglingHide,
  onConfirmDelete,
  onCancelDelete,
  onConfirmToggleHide,
  onCancelToggleHide
}) => {
  const deleteModalStyle: React.CSSProperties = {
    position: 'fixed' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
  };

  const deleteModalContentStyle: React.CSSProperties = {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '30px',
    maxWidth: '400px',
    width: '90%',
    textAlign: 'center' as const,
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
  };

  const deleteModalTitleStyle: React.CSSProperties = {
    fontSize: '18px',
    fontWeight: 'bold',
    marginBottom: '20px',
    color: '#333',
  };

  const deleteModalButtonsStyle: React.CSSProperties = {
    display: 'flex',
    gap: '15px',
    justifyContent: 'center',
  };

  const deleteModalButtonStyle: React.CSSProperties = {
    padding: '12px 24px',
    border: 'none',
    borderRadius: '6px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s ease',
  };

  const deleteModalButtonYesStyle: React.CSSProperties = {
    backgroundColor: '#dc3545',
    color: 'white',
  };

  const deleteModalButtonNoStyle: React.CSSProperties = {
    backgroundColor: '#6c757d',
    color: 'white',
  };

  const deleteModalButtonDisabledStyle: React.CSSProperties = {
    opacity: 0.6,
    cursor: 'not-allowed',
  };

  return (
    <>
      {/* Delete Confirmation Modal */}
      {photoToDelete && (
        <div style={deleteModalStyle}>
          <div style={deleteModalContentStyle}>
            <div style={deleteModalTitleStyle}>
              האם תרצה למחוק את התמונה?
            </div>
            <div style={deleteModalButtonsStyle}>
              <button
                style={{
                  ...deleteModalButtonStyle,
                  ...deleteModalButtonYesStyle,
                  ...(isDeleting ? deleteModalButtonDisabledStyle : {})
                }}
                onClick={onConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? 'מוחק...' : 'כן'}
              </button>
              <button
                style={{
                  ...deleteModalButtonStyle,
                  ...deleteModalButtonNoStyle
                }}
                onClick={onCancelDelete}
                disabled={isDeleting}
              >
                לא
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hide/Unhide Confirmation Modal */}
      {photoToHide && (
        <div style={deleteModalStyle}>
          <div style={deleteModalContentStyle}>
            <div style={deleteModalTitleStyle}>
              {photoToHide.status === 'hidden' 
                ? 'האם תרצה להציג את התמונה בלוח הזמנים?'
                : 'האם תרצה להסתיר את התמונה מלוח הזמנים?'}
            </div>
            <div style={deleteModalButtonsStyle}>
              <button
                style={{
                  ...deleteModalButtonStyle,
                  backgroundColor: photoToHide.status === 'hidden' ? '#4CAF50' : '#ff9800',
                  color: 'white',
                  ...(isTogglingHide ? deleteModalButtonDisabledStyle : {})
                }}
                onClick={onConfirmToggleHide}
                disabled={isTogglingHide}
              >
                {isTogglingHide ? 'מעדכן...' : 'כן'}
              </button>
              <button
                style={{
                  ...deleteModalButtonStyle,
                  ...deleteModalButtonNoStyle
                }}
                onClick={onCancelToggleHide}
                disabled={isTogglingHide}
              >
                לא
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

