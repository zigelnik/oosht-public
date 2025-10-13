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
import { styles } from '../styles';
import { EventData, EventFormData, eventTypes } from '../types';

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
  gap: '12px'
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
  // Per-field editing: when not globally editing, allow clicking icons to toggle a single field into edit mode.
  // We piggyback on the parent save/cancel buttons; the formData already tracks staged values.
  const [inlineEditing, setInlineEditing] = React.useState<Record<EditableField, boolean>>({
    name: false,
    date: false,
    type: false,
    location: false
  });

  const [liveFeedUrl, setLiveFeedUrl] = React.useState('');

  // Generate live feed URL dynamically based on current domain
  React.useEffect(() => {
    if (event?.id && typeof window !== 'undefined') {
      const currentOrigin = window.location.origin;
      setLiveFeedUrl(`${currentOrigin}/live/${event.id}`);
    }
  }, [event?.id]);

  const nameInputRef = React.useRef<HTMLInputElement>(null);
  const dateInputRef = React.useRef<HTMLInputElement>(null);
  const typeSelectRef = React.useRef<HTMLSelectElement>(null);
  const locationInputRef = React.useRef<HTMLInputElement>(null);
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

  const enableInline = (field: EditableField) => {
    if (!isEditing) setInlineEditing({ ...inlineEditing, [field]: true });
    if (onStartEditing && !isEditing) onStartEditing();
    if (field === 'date') {
      setTimeout(() => openDatePicker(), 0);
    } else if (field === 'name') {
      setTimeout(() => nameInputRef.current?.focus(), 0);
    } else if (field === 'type') {
      setTimeout(() => {
        typeSelectRef.current?.focus();
        typeSelectRef.current?.click();
      }, 0);
    } else if (field === 'location') {
      setTimeout(() => locationInputRef.current?.focus(), 0);
    }
  };

  if (isEditing) {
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
              ref={nameInputRef}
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
            <input
              type="date"
              id="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              style={{ ...inputFieldStyle, textAlign: 'right', direction: 'rtl' }}
              ref={dateInputRef}
              required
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
            <svg onClick={() => { 
              const el = typeSelectRef.current;
              if (el) {
                el.focus();
                const mouseEvent = new MouseEvent('mousedown', { bubbles: true });
                el.dispatchEvent(mouseEvent);
              }
            }} style={{ ...iconStyle, cursor: 'pointer' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                <button style={{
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
        </div>
      </div>
    );
  }

  return (
      <div style={containerWithButtonsStyle}>
      <div style={panelStyle} data-panel="general-settings">
        <div style={fieldWrapperStyle}>
        <label style={labelStyle}>שם האירוע</label>
          <div style={{ ...fieldContainerStyle, justifyContent: 'space-between' }}>
          {inlineEditing.name ? (
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              style={{ ...inputFieldStyle, textAlign: 'right' }}
              ref={nameInputRef}
              required
            />
          ) : (
            <div style={{ ...inputFieldStyle, textAlign: 'right' }}>{event?.name}</div>
          )}
          <svg onClick={() => enableInline('name')} style={{ ...iconStyle, cursor: 'pointer' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </div>
        </div>
      
        <div style={fieldWrapperStyle}>
          <label style={labelStyle}>תאריך</label>
          <div style={{ ...fieldContainerStyle, justifyContent: 'space-between' }}>
            <input
              type="date"
              id="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              style={{ ...inputFieldStyle, textAlign: 'right', direction: 'rtl' }}
              ref={dateInputRef}
              readOnly={!inlineEditing.date && !isEditing}
              required
            />
            <svg onClick={() => enableInline('date')} style={{ ...iconStyle, cursor: 'pointer' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        </div>
      
        <div style={fieldWrapperStyle}>
        <label style={labelStyle}>סוג אירוע</label>
          <div style={{ ...fieldContainerStyle, justifyContent: 'space-between' }}>
            {inlineEditing.type ? (
            <select
              id="type"
              name="type"
              value={formData.type}
              onChange={handleInputChange}
                style={{ ...inputFieldStyle, textAlign: 'right' }}
              ref={typeSelectRef}
              required
            >
                {eventTypes.map(type => (
                  <option key={type} value={type}>{getTypeLabel(type)}</option>
                ))}
            </select>
          ) : (
            <div style={{ ...inputFieldStyle, textAlign: 'right' }}>{getTypeLabel(event?.type || '')}</div>
          )}
            <svg onClick={() => { 
              if (!inlineEditing.type) {
                setInlineEditing({ ...inlineEditing, type: true });
                if (onStartEditing && !isEditing) onStartEditing();
                setTimeout(() => {
                  const el = typeSelectRef.current;
                  if (el) {
                    el.focus();
                    const mouseEvent = new MouseEvent('mousedown', { bubbles: true });
                    el.dispatchEvent(mouseEvent);
                  }
                }, 50);
              } else {
                const el = typeSelectRef.current;
                if (el) {
                  el.focus();
                  const mouseEvent = new MouseEvent('mousedown', { bubbles: true });
                  el.dispatchEvent(mouseEvent);
                }
              }
            }} style={{ ...iconStyle, cursor: 'pointer' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
        </div>
      
        <div style={fieldWrapperStyle}>
        <label style={labelStyle}>מיקום</label>
          <div style={{ ...fieldContainerStyle, justifyContent: 'space-between' }}>
          {inlineEditing.location ? (
            <input
              type="text"
              id="location"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              style={{ ...inputFieldStyle, textAlign: 'right' }}
              ref={locationInputRef}
              required
            />
          ) : (
            <div style={{ ...inputFieldStyle, textAlign: 'right' }}>{event?.location}</div>
          )}
          <svg onClick={() => enableInline('location')} style={{ ...iconStyle, cursor: 'pointer' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                <button style={{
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
        </div>
    </div>
  );
};

export default GeneralTab; 