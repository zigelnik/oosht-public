/**
 * Reject Modal Component
 */

import React from 'react';
import { Post } from '@/features/live-feed';
import {
  rejectModalStyle,
  rejectModalContentStyle,
  rejectModalTitleStyle,
  rejectModalButtonsStyle,
  rejectModalButtonStyle,
  rejectModalButtonYesStyle,
  rejectModalButtonNoStyle,
  rejectModalButtonDisabledStyle
} from '../styles';

interface RejectModalProps {
  post: Post | null;
  isRejecting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const RejectModal: React.FC<RejectModalProps> = ({
  post,
  isRejecting,
  onConfirm,
  onCancel
}) => {
  if (!post) return null;

  return (
    <div style={rejectModalStyle}>
      <div style={rejectModalContentStyle}>
        <div style={rejectModalTitleStyle}>
          האם אתה בטוח שברצונך לדחות פוסט זה?
        </div>
        <div style={rejectModalButtonsStyle}>
          <button
            style={{
              ...rejectModalButtonStyle,
              ...rejectModalButtonYesStyle,
              ...(isRejecting ? rejectModalButtonDisabledStyle : {})
            }}
            onClick={onConfirm}
            disabled={isRejecting}
          >
            {isRejecting ? 'דוחה...' : 'כן'}
          </button>
          <button
            style={{
              ...rejectModalButtonStyle,
              ...rejectModalButtonNoStyle
            }}
            onClick={onCancel}
            disabled={isRejecting}
          >
            לא
          </button>
        </div>
      </div>
    </div>
  );
};

