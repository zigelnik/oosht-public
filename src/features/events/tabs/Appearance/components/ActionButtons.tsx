/**
 * Action Buttons Component
 */

import React from 'react';
import { styles } from '../../../styles';
import { actionButtonsStyle } from '../styles';

interface ActionButtonsProps {
  isSaving?: boolean;
  onCancel?: () => void;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({ isSaving, onCancel }) => {
  return (
    <div style={actionButtonsStyle}>
      <button
        type="submit"
        style={{
          ...styles.saveButton,
          opacity: isSaving ? 0.7 : 1
        }}
        disabled={isSaving}
      >
        {isSaving ? 'שומר... ' : 'שמור שינויים'}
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
  );
};

