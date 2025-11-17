/**
 * General Event Details Tab
 * 
 * This component renders the general information tab for event details,
 * handling both view and edit modes. It displays/edits basic event information
 * like name, date, type, and location. The component is purely presentational
 * and receives all data and handlers as props.
 */

import React from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { styles } from '../../styles';
import { EventData, EventFormData, eventTypes } from '../../types';

interface GeneralTabProps {
  event: EventData | null;
  isEditing: boolean;
  formData: EventFormData;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onStartEditing?: () => void;
  onCancel?: () => void;
  isSaving?: boolean;
  onDelete?: () => void;
  isDeleting?: boolean;
}

const fieldWrapperStyle: React.CSSProperties = {
  marginBottom: '20px',
  direction: 'rtl'
};

const labelStyle: React.CSSProperties = {
  fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontSize: '16px',
  fontWeight: '700',
  color: '#333333',
  textAlign: 'right',
  marginBottom: '10px',
  display: 'block'
};

const fieldContainerStyle: React.CSSProperties = {
  backgroundColor: 'white',
  border: '1px solid #d9d9d9',
  borderRadius: '10px',
  padding: '12px 20px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  direction: 'rtl',
  gap: '12px',
};

const inputFieldStyle: React.CSSProperties = {
  flex: 1,
  border: 'none',
  fontSize: '16px',
  fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  textAlign: 'right',
  direction: 'rtl',
  backgroundColor: 'transparent',
  outline: 'none',
  color: '#333333'
};

const iconStyle: React.CSSProperties = {
  width: '20px',
  height: '20px',
  color: '#666',
  flexShrink: 0
};

const containerWithButtonsStyle: React.CSSProperties = {
  display: 'flex',
  gap: '200px',
  alignItems: 'center',
  justifyContent: 'flex-start',
  direction: 'rtl',
  width: '100%'
};

const panelStyle: React.CSSProperties = {
  backgroundColor: 'white',
  borderRadius: '10px',
  boxShadow: '0 2px 12px rgba(0,0,0,0.12)',
  padding: '16px',
  width: '420px'
};

const buttonGroupStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '20px',
  alignItems: 'center',
  justifyContent: 'center',
  height: '100%',
  paddingTop: '0'
};

const qrContainerStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '15px',
  padding: '20px',
  backgroundColor: 'white',
  borderRadius: '12px',
  boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
};

const actionButtonsStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'row',
  gap: '15px',
  alignItems: 'center',
  justifyContent: 'center'
};

type EditableField = 'name' | 'date' | 'type' | 'location';

const typeLabelMap: Record<string, string> = {
  Wedding: 'חתונה',
  Birthday: 'יום הולדת',
  Conference: 'כנס',
  Corporate: 'אירוע חברה',
  Party: 'מסיבה',
  Other: 'אחר'
};

const getTypeLabel = (value: string) => typeLabelMap[value] || value;

// Helper function to ensure date is in YYYY-MM-DD format
const formatDateForInput = (dateStr: string): string => {
  if (!dateStr) return '';
  // If already in YYYY-MM-DD format, return as is
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr;
  }
  // Try to parse and format the date
  const date = new Date(dateStr);
  if (!isNaN(date.getTime())) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return dateStr;
};

// Helper function to show DD/MM/YYYY to the user
const formatDateForDisplay = (dateStr: string): string => {
  if (!dateStr) return '';
  // If value is already in input format
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const [, y, m, d] = match;
    return `${d}/${m}/${y}`;
  }
  // Try to parse loose formats
  const date = new Date(dateStr);
  if (!isNaN(date.getTime())) {
    const y = String(date.getFullYear());
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${d}/${m}/${y}`;
  }
  return dateStr;
};

const GeneralTab: React.FC<GeneralTabProps> = ({
  event,
  isEditing,
  formData,
  handleInputChange,
  onStartEditing,
  onCancel,
  isSaving,
  onDelete,
  isDeleting
}) => {
  const [liveFeedUrl, setLiveFeedUrl] = React.useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = React.useState('');

  // Generate live feed URL dynamically based on current domain
  React.useEffect(() => {
    if (event?.id && typeof window !== 'undefined') {
      const currentOrigin = window.location.origin;
      setLiveFeedUrl(`${currentOrigin}/live/${event.id}`);
    }
  }, [event?.id]);

  const dateInputRef = React.useRef<HTMLInputElement>(null);
  const typeSelectRef = React.useRef<HTMLSelectElement>(null);
  
  const openDatePicker = () => {
    const el = dateInputRef.current;
    if (!el) return;
    el.focus();
    // @ts-ignore - showPicker is supported on many modern browsers
    if (typeof el.showPicker === 'function') {
      // @ts-ignore
      el.showPicker();
    } else {
      el.click();
    }
  };

  const openTypeDropdown = () => {
    const el = typeSelectRef.current;
    if (el) {
      el.focus();
      // Try multiple methods to open the dropdown
      setTimeout(() => {
        if (el.showPicker && typeof el.showPicker === 'function') {
          // @ts-ignore - showPicker is supported on modern browsers
          el.showPicker();
        } else {
          // Fallback: simulate click
          const clickEvent = new MouseEvent('mousedown', { 
            bubbles: true, 
            cancelable: true,
            view: window 
          });
          el.dispatchEvent(clickEvent);
        }
      }, 0);
    }
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
    setDeleteConfirmName('');
  };

  const handleDeleteCancel = () => {
    setShowDeleteConfirm(false);
    setDeleteConfirmName('');
  };

  const handleDeleteConfirm = () => {
    if (!onDelete || !event) return;
    
    // Check if the typed name matches the event name exactly
    if (deleteConfirmName.trim() === event.name.trim()) {
      setShowDeleteConfirm(false);
      setDeleteConfirmName('');
      onDelete();
    }
  };

  const isDeleteNameValid = deleteConfirmName.trim() === (event?.name || '').trim();

  // Always render in edit mode
  return (
      <div style={containerWithButtonsStyle}>
      <div style={panelStyle} data-panel="general-settings">
          <div style={fieldWrapperStyle}>
          <label style={labelStyle}>שם האירוע</label>
          <div style={fieldContainerStyle}>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              style={inputFieldStyle}
              placeholder="החתונה של עידו ודור"
              required
            />
            <svg style={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          </div>
          </div>
          
          <div style={fieldWrapperStyle}>
          <label style={labelStyle}>תאריך</label>
          <div style={fieldContainerStyle}>
            <div
              onClick={openDatePicker}
              style={{ ...inputFieldStyle, textAlign: 'right', cursor: 'pointer' }}
              aria-label="תאריך"
            >
              {formatDateForDisplay(formData.date)}
            </div>
            <input
              type="date"
              id="date"
              name="date"
              value={formatDateForInput(formData.date)}
              onChange={handleInputChange}
              ref={dateInputRef}
              required
              style={{ position: 'absolute', opacity: 0, width: 0, height: 0, pointerEvents: 'none' }}
            />
            <svg onClick={openDatePicker} style={{ ...iconStyle, cursor: 'pointer' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          </div>
          
          <div style={fieldWrapperStyle}>
          <label style={labelStyle}>סוג אירוע</label>
          <div style={fieldContainerStyle}>
            <select
              id="type"
              name="type"
              value={formData.type}
              onChange={handleInputChange}
              style={inputFieldStyle}
              ref={typeSelectRef}
              required
            >
              {eventTypes.map(type => (
                <option key={type} value={type}>{getTypeLabel(type)}</option>
              ))}
            </select>
            <svg onClick={openTypeDropdown} style={{ ...iconStyle, cursor: 'pointer' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
          </div>
          
          <div style={fieldWrapperStyle}>
          <label style={labelStyle}>מיקום</label>
          <div style={fieldContainerStyle}>
            <input
              type="text"
              id="location"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              style={inputFieldStyle}
              placeholder="GrayStar יהוד"
              required
            />
            <svg style={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          </div>
          </div>
        </div>
        <div style={buttonGroupStyle}>
          {liveFeedUrl && (
            <div style={qrContainerStyle}>
              <QRCodeSVG value={liveFeedUrl} size={150} />
              <Link href={`/live/${event?.id}`} target="_blank" rel="noopener noreferrer">
                <button type="button" style={{
                  ...styles.viewButton,
                  padding: '10px 24px',
                  fontSize: '14px',
                  fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                }}>
                 כניסה לדף האירוע
                </button>
              </Link>
            </div>
          )}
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
              onClick={handleDeleteClick}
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
        </div>
        
        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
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
          }} onClick={handleDeleteCancel}>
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
                  onChange={(e) => setDeleteConfirmName(e.target.value)}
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
                      handleDeleteConfirm();
                    } else if (e.key === 'Escape') {
                      handleDeleteCancel();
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
                  onClick={handleDeleteCancel}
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
                  onClick={handleDeleteConfirm}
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
        )}
    </div>
  );
};

export default GeneralTab; 