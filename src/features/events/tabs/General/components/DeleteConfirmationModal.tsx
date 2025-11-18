/**
 * Delete Confirmation Modal Component
 */

import React from 'react';
import { EventData } from '../../../types';

interface DeleteConfirmationModalProps {
  event: EventData | null;
  show: boolean;
  deleteConfirmName: string;
  onNameChange: (name: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
  event,
  show,
  deleteConfirmName,
  onNameChange,
  onConfirm,
  onCancel
}) => {
  if (!show) return null;

  const isDeleteNameValid = deleteConfirmName.trim() === (event?.name || '').trim();

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      direction: 'rtl'
    }} onClick={onCancel}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '16px',
        padding: '32px',
        maxWidth: '500px',
        width: '90%',
        boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
        direction: 'rtl'
      }} onClick={(e) => e.stopPropagation()}>
        <h2 style={{
          fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          fontSize: '24px',
          fontWeight: '700',
          color: '#333333',
          marginBottom: '20px',
          textAlign: 'right'
        }}>
          מחק אירוע
        </h2>
        <p style={{
          fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          fontSize: '16px',
          color: '#666666',
          marginBottom: '24px',
          textAlign: 'right',
          lineHeight: '1.5'
        }}>
          פעולה זו תמחק את האירוע וכל התוכן הקשור אליו לצמיתות. פעולה זו לא ניתנת לביטול.
        </p>
        <p style={{
          fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          fontSize: '16px',
          fontWeight: '700',
          color: '#333333',
          marginBottom: '12px',
          textAlign: 'right'
        }}>
          כדי לאשר, אנא הקלד את שם האירוע:
        </p>
        <div style={{
          backgroundColor: 'white',
          border: isDeleteNameValid ? '2px solid #4CAF50' : '2px solid #d9d9d9',
          borderRadius: '10px',
          padding: '12px 20px',
          marginBottom: '24px',
          direction: 'rtl'
        }}>
          <input
            type="text"
            value={deleteConfirmName}
            onChange={(e) => onNameChange(e.target.value)}
            style={{
              width: '100%',
              border: 'none',
              fontSize: '16px',
              fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              textAlign: 'right',
              direction: 'rtl',
              backgroundColor: 'transparent',
              outline: 'none',
              color: '#333333'
            }}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter' && isDeleteNameValid) {
                onConfirm();
              } else if (e.key === 'Escape') {
                onCancel();
              }
            }}
          />
        </div>
        {deleteConfirmName && !isDeleteNameValid && (
          <p style={{
            fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            fontSize: '14px',
            color: '#f44336',
            marginBottom: '16px',
            textAlign: 'right'
          }}>
            שם האירוע לא תואם
          </p>
        )}
        <div style={{
          display: 'flex',
          gap: '15px',
          justifyContent: 'flex-end',
          direction: 'rtl'
        }}>
          <button
            type="button"
            onClick={onCancel}
            style={{
              padding: '12px 32px',
              backgroundColor: '#311F62',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              fontSize: '16px',
              fontWeight: '600',
              fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              transition: 'all 0.3s ease'
            }}
          >
            ביטול
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!isDeleteNameValid}
            style={{
              padding: '12px 32px',
              backgroundColor: isDeleteNameValid ? '#f44336' : '#cccccc',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: isDeleteNameValid ? 'pointer' : 'not-allowed',
              fontSize: '16px',
              fontWeight: '600',
              fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              transition: 'all 0.3s ease',
              opacity: isDeleteNameValid ? 1 : 0.6
            }}
          >
            מחק לצמיתות
          </button>
        </div>
      </div>
    </div>
  );
};

