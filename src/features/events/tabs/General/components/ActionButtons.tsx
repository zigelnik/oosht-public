/**
 * Action Buttons Component
 */

import React from 'react';
import { styles } from '../../../styles';
import { actionButtonsStyle } from '../styles';

interface ActionButtonsProps {
  isSaving?: boolean;
  isDeleting?: boolean;
  onCancel?: () => void;
  onDelete?: () => void;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  isSaving,
  isDeleting,
  onCancel,
  onDelete
}) => {
  return (
    <>
      <div style={actionButtonsStyle}>
        <button
          type="submit"
          style={{
            ...styles.saveButton,
            opacity: isSaving ? 0.7 : 1
          }}
          disabled={isSaving}
        >
          {isSaving ? 'שומר...' : 'שמור שינויים'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          style={styles.cancelButton}
          disabled={isSaving}
        >
          ביטול
        </button>
      </div>
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          style={{
            ...styles.deleteButton,
            opacity: isDeleting ? 0.7 : 1,
            fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            fontSize: '16px',
            fontWeight: '600',
            padding: '12px 32px',
            borderRadius: '12px'
          }}
          disabled={isDeleting}
        >
          {isDeleting ? 'מוחק...' : 'מחק אירוע'}
        </button>
      )}
    </>
  );
};

