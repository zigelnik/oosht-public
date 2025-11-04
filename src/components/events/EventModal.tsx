/**
 * Event Creation Modal
 * 
 * This component renders a modal dialog for creating new events.
 * It initially shows only the basic event details (name, date, type, location)
 * and allows users to optionally configure design settings via a toggle button.
 * The form handles validation, image uploads, and submission to Firestore.
 */

import React, { useState, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { db } from '@/lib/firebaseConfig';
import { collection, addDoc, updateDoc, arrayUnion, doc, setDoc } from 'firebase/firestore';
import { serverTimestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEventCreated?: () => void;
}

interface EventFormData {
  name: string;
  date: string;
  type: string;
  location: string;
  designSettings: {
    theme: string;
    primaryColor: string;
    secondaryColor: string;
    font: string;
    logoUrl: string;
  };
}

const eventTypes = [
  'חתונה',
  'בר מצווה',
  'בת מצווה',
  'יום הולדת',
  'כנס',
  'אירוע עסקי',
  'מסיבה',
  'אחר'
];

const themeOptions = [
  'ברירת מחדל',
  'מודרני',
  'קלאסי',
  'אלגנטי',
  'שובב',
  'מינימלי'
];

const fontOptions = [
  'Assistant, sans-serif',
  'Roboto, sans-serif',
  'Heebo, sans-serif',
  'Open Sans Hebrew, sans-serif',
  'Noto Sans Hebrew, sans-serif'
];

const EventModal: React.FC<EventModalProps> = ({ isOpen, onClose, onEventCreated }) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<EventFormData>({
    name: '',
    date: '',
    type: 'חתונה', // Default value
    location: '',
    designSettings: {
      theme: 'ברירת מחדל',
      primaryColor: '#4CAF50',
      secondaryColor: '#2196F3',
      font: 'Assistant, sans-serif',
      logoUrl: '',
    }
  });
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>('');
  // State to control visibility of design settings
  const [showDesignSettings, setShowDesignSettings] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    if (name.startsWith('designSettings.')) {
      const designSettingName = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        designSettings: {
          ...prev.designSettings,
          [designSettingName]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadLogo = async (eventId: string): Promise<string> => {
    if (!logoFile) return '';
    
    const storage = getStorage();
    const storageRef = ref(storage, `event-logos/${eventId}/${logoFile.name}`);
    
    try {
      const uploadResult = await uploadBytes(storageRef, logoFile);
      const downloadURL = await getDownloadURL(uploadResult.ref);
      return downloadURL;
    } catch (error) {
      console.error('Error uploading logo:', error);
      throw new Error('Failed to upload logo');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      setError('You must be logged in to create an event');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      // Create event document in Firestore
      const eventDoc = await addDoc(collection(db, 'events'), {
        name: formData.name,
        date: formData.date,
        type: formData.type,
        location: formData.location,
        userId: user.uid,
        createdAt: serverTimestamp(),
        designSettings: formData.designSettings,
        // Initialize empty arrays for posts and attendees
        posts: [],
        attendees: []
      });

      // Create eventMemberships document with OWNER role
      const membershipDocId = `${eventDoc.id}_${user.uid}`;
      await setDoc(doc(db, 'eventMemberships', membershipDocId), {
        eventId: eventDoc.id,
        userId: user.uid,
        role: 'OWNER',
        createdAt: serverTimestamp(),
      });

      // Upload logo if provided and update event document
      if (logoFile) {
        try {
          const logoUrl = await uploadLogo(eventDoc.id);
          await updateDoc(doc(db, 'events', eventDoc.id), {
            'designSettings.logoUrl': logoUrl
          });
        } catch (logoError) {
          console.error('Error uploading logo, but event was created:', logoError);
          // Don't fail the entire operation if logo upload fails
        }
      }

      setSuccess(true);
      
      // Call the callback to refresh the events list
      if (onEventCreated) {
        onEventCreated();
      }
      
      // Close the modal after a short delay
      setTimeout(() => {
        onClose();
      }, 1500);
      
    } catch (err: any) {
      console.error('Error creating event:', err);
      setError(err.message || 'An error occurred while creating the event');
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalOverlayStyle: React.CSSProperties = {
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
    fontFamily: 'Assistant, sans-serif'
  };

  const modalContentStyle: React.CSSProperties = {
    borderRadius: '2.5rem',
    background: '#F2F2F2',
    width: 'min(38rem, 95vw)',
    maxHeight: '95vh',
    flexShrink: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: 'clamp(1rem, 4vw, 2rem)',
    boxShadow: '0 4px 8px rgba(0, 0, 0, 0.2)',
    position: 'relative',
    overflow: 'auto',
    scrollbarWidth: 'none', // Firefox
    msOverflowStyle: 'none' // IE/Edge
  };

  const titleStyle: React.CSSProperties = {
    color: '#311F62',
    textAlign: 'center',
    fontFamily: 'Assistant',
    fontSize: 'clamp(1.25rem, 4vw, 1.875rem)',
    fontStyle: 'normal',
    fontWeight: 700,
    lineHeight: '1.2',
    maxWidth: '15.75rem',
    flexShrink: 0,
    marginBottom: 'clamp(0.5rem, 2vw, 1rem)'
  };

  const mainFrameStyle: React.CSSProperties = {
    display: 'flex',
    width: '100%',
    maxWidth: 'min(25.4375rem, 90vw)',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 'clamp(1rem, 3vw, 2rem)'
  };

  const formContainerStyle: React.CSSProperties = {
    display: 'flex',
    width: '100%',
    maxWidth: 'min(25.4375rem, 90vw)',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 'clamp(1rem, 3vw, 1.5625rem)'
  };

  const fieldGroupStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '0.5rem',
    alignSelf: 'stretch'
  };

  const labelStyle: React.CSSProperties = {
    color: '#333',
    textAlign: 'right',
    fontFamily: 'Roboto',
    fontSize: 'clamp(0.875rem, 2.5vw, 1rem)',
    fontStyle: 'normal',
    fontWeight: 400,
    lineHeight: '1.5',
    alignSelf: 'stretch'
  };

  const inputStyle: React.CSSProperties = {
    height: 'clamp(2.5rem, 6vw, 2.625rem)',
    flexShrink: 0,
    alignSelf: 'stretch',
    borderRadius: '0.625rem',
    border: '1px solid #D9D9D9',
    background: 'rgba(217, 217, 217, 0.00)',
    padding: 'clamp(0.5rem, 2vw, 0.6875rem) clamp(1rem, 3vw, 1.25rem)',
    fontSize: 'clamp(0.875rem, 2.5vw, 1rem)',
    fontFamily: 'Roboto',
    textAlign: 'right',
    direction: 'rtl'
  };

  const selectStyle: React.CSSProperties = {
    height: 'clamp(2.5rem, 6vw, 2.625rem)',
    flexShrink: 0,
    alignSelf: 'stretch',
    borderRadius: '0.625rem',
    border: '1px solid #D9D9D9',
    background: 'rgba(217, 217, 217, 0.00)',
    padding: 'clamp(0.5rem, 2vw, 0.6875rem) clamp(1rem, 3vw, 1.25rem)',
    fontSize: 'clamp(0.875rem, 2.5vw, 1rem)',
    fontFamily: 'Roboto',
    textAlign: 'right',
    direction: 'rtl'
  };

  const designSettingsButtonStyle: React.CSSProperties = {
    display: 'flex',
    width: '100%',
    maxWidth: 'min(25.4375rem, 90vw)',
    height: 'clamp(3rem, 7vw, 3.75rem)',
    padding: 'clamp(0.75rem, 2vw, 0.875rem) clamp(1rem, 4vw, 2rem)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '0.625rem',
    flexShrink: 0,
    borderRadius: '0.5rem',
    background: '#F5066C',
    border: 'none',
    color: 'white',
    fontSize: 'clamp(0.875rem, 2.5vw, 1rem)',
    fontFamily: 'Assistant',
    fontWeight: 600,
    cursor: 'pointer'
  };

  const buttonContainerStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'row',
    gap: 'clamp(0.5rem, 2vw, 1rem)',
    marginTop: 'clamp(0.5rem, 2vw, 1rem)',
    flexWrap: 'wrap',
    justifyContent: 'center'
  };

  const cancelButtonStyle: React.CSSProperties = {
    display: 'flex',
    width: 'clamp(9rem, 25vw, 11.4375rem)',
    minWidth: '8rem',
    height: 'clamp(3rem, 7vw, 3.5rem)',
    padding: 'clamp(0.75rem, 2vw, 0.875rem) clamp(1rem, 3vw, 2rem)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '0.625rem',
    flexShrink: 0,
    borderRadius: '0.5rem',
    background: '#F00',
    border: 'none',
    color: 'white',
    fontSize: 'clamp(0.875rem, 2.5vw, 1rem)',
    fontFamily: 'Assistant',
    fontWeight: 600,
    cursor: 'pointer'
  };

  const createButtonStyle: React.CSSProperties = {
    display: 'flex',
    width: 'clamp(9rem, 25vw, 11.4375rem)',
    minWidth: '8rem',
    height: 'clamp(3rem, 7vw, 3.5rem)',
    padding: 'clamp(0.75rem, 2vw, 0.875rem) clamp(1rem, 3vw, 2rem)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '0.625rem',
    flexShrink: 0,
    borderRadius: '0.5rem',
    background: '#311F62',
    border: 'none',
    color: 'white',
    fontSize: 'clamp(0.875rem, 2.5vw, 1rem)',
    fontFamily: 'Assistant',
    fontWeight: 600,
    cursor: 'pointer',
    opacity: isSubmitting ? 0.7 : 1
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <style>
        {`
          .modal-content::-webkit-scrollbar {
            display: none;
          }
          
          @media (max-width: 480px) {
            .button-container {
              flex-direction: column !important;
              align-items: center;
              gap: 0.75rem !important;
            }
            
            .action-button {
              width: 100% !important;
              max-width: 280px !important;
            }
            
            .modal-content {
              margin: 0.5rem !important;
              border-radius: 1.5rem !important;
            }
          }
        `}
      </style>
      <div 
        style={modalContentStyle}
        className="modal-content"
        onClick={e => e.stopPropagation()}
      >
        <div style={titleStyle}>
          צור אירוע חדש
        </div>
        
        {success ? (
          <div style={{ 
            color: '#4CAF50', 
            fontSize: '1.2rem', 
            fontWeight: 600,
            textAlign: 'center',
            fontFamily: 'Assistant'
          }}>
            אירוע נוצר בהצלחה!
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={mainFrameStyle}>
            <div style={formContainerStyle}>
              {/* Event Name Field */}
              <div style={fieldGroupStyle}>
                <label htmlFor="name" style={labelStyle}>
                  איך נקרא לאירוע?
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  style={inputStyle}
                  placeholder="הכנס שם אירוע"
                  required
                />
              </div>
              
              {/* Date Field */}
              <div style={fieldGroupStyle}>
                <label htmlFor="date" style={labelStyle}>
                  תאריך
                </label>
                <input
                  type="date"
                  id="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  style={inputStyle}
                  required
                />
              </div>
              
              {/* Event Type Field */}
              <div style={fieldGroupStyle}>
                <label htmlFor="type" style={labelStyle}>
                  סוג אירוע
                </label>
                <select
                  id="type"
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  style={selectStyle}
                  required
                >
                  {eventTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              
              {/* Location Field */}
              <div style={fieldGroupStyle}>
                <label htmlFor="location" style={labelStyle}>
                  מיקום
                </label>
                <div style={{ position: 'relative', width: '100%' }}>
                  <input
                    type="text"
                    id="location"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    style={{
                      ...inputStyle,
                      paddingRight: 'clamp(2.5rem, 7vw, 3rem)' // Make space for the icon
                    }}
                    placeholder="הכנס מיקום אירוע"
                    required
                  />
                  <div style={{
                    position: 'absolute',
                    right: 'clamp(0.75rem, 2.5vw, 1rem)',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    pointerEvents: 'none'
                  }}>
                    <svg width="22" height="25" viewBox="0 0 22 25" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: 'clamp(16px, 4vw, 22px)', height: 'auto' }}>
                      <path d="M11 24.4444C12.5217 24.4444 13.9517 24.1236 15.29 23.4819C16.6283 22.8403 17.7925 21.9694 18.7825 20.8694C19.7725 19.7694 20.5563 18.4759 21.1338 16.9889C21.7113 15.5019 22 13.913 22 12.2222C22 10.5315 21.7113 8.94259 21.1338 7.45556C20.5563 5.96852 19.7725 4.675 18.7825 3.575C17.7925 2.475 16.6283 1.60417 15.29 0.962501C13.9517 0.320834 12.5217 8.28622e-07 11 9.6165e-07C9.47833 1.09468e-06 8.04834 0.320835 6.71 0.962501C5.37167 1.60417 4.2075 2.475 3.2175 3.575C2.2275 4.675 1.44375 5.96852 0.866254 7.45556C0.288752 8.94259 2.82804e-06 10.5315 2.97585e-06 12.2222C3.12366e-06 13.913 0.288753 15.5019 0.866254 16.9889C1.44375 18.4759 2.2275 19.7694 3.2175 20.8694C4.2075 21.9694 5.37167 22.8403 6.71 23.4819C8.04834 24.1236 9.47834 24.4444 11 24.4444ZM11 18.9444C10.175 18.0278 9.44167 17.0806 8.8 16.1028C8.25 15.2676 7.74584 14.3509 7.2875 13.3528C6.82917 12.3546 6.6 11.3667 6.6 10.3889C6.6 9.04445 7.03084 7.89352 7.8925 6.93611C8.75417 5.97871 9.79 5.5 11 5.5C12.21 5.5 13.2458 5.9787 14.1075 6.93611C14.9692 7.89352 15.4 9.04444 15.4 10.3889C15.4 11.3667 15.1708 12.3546 14.7125 13.3528C14.2542 14.3509 13.75 15.2676 13.2 16.1028C12.5583 17.0806 11.825 18.0278 11 18.9444ZM11 12.2222C11.4583 12.2222 11.8479 12.044 12.1688 11.6875C12.4896 11.331 12.65 10.8981 12.65 10.3889C12.65 9.87963 12.4896 9.44676 12.1688 9.09028C11.8479 8.7338 11.4583 8.55556 11 8.55556C10.5417 8.55556 10.1521 8.7338 9.83125 9.09028C9.51042 9.44676 9.35 9.87963 9.35 10.3889C9.35 10.8981 9.51042 11.331 9.83125 11.6875C10.1521 12.044 10.5417 12.2222 11 12.2222Z" fill="#311F62"/>
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Design Settings Button */}
            <button 
              type="button" 
              onClick={() => setShowDesignSettings(!showDesignSettings)}
              style={designSettingsButtonStyle}
            >
              הגדרות עיצוב
            </button>

            {/* Design Settings Section */}
            {showDesignSettings && (
              <div style={{
                ...formContainerStyle,
                background: 'white',
                borderRadius: '1rem',
                padding: '1.5rem',
                marginTop: '1rem'
              }}>
                <h3 style={{ 
                  color: '#311F62', 
                  fontFamily: 'Assistant',
                  fontSize: '1.25rem',
                  fontWeight: 600,
                  marginBottom: '1rem',
                  textAlign: 'right',
                  alignSelf: 'stretch'
                }}>
                  הגדרות עיצוב מתקדמות
                </h3>
                
                <div style={fieldGroupStyle}>
                  <label htmlFor="theme" style={labelStyle}>ערכת נושא</label>
                  <select
                    id="theme"
                    name="designSettings.theme"
                    value={formData.designSettings.theme}
                    onChange={handleChange}
                    style={selectStyle}
                  >
                    {themeOptions.map(theme => (
                      <option key={theme} value={theme}>{theme}</option>
                    ))}
                  </select>
                </div>
                
                <div style={fieldGroupStyle}>
                  <label htmlFor="primaryColor" style={labelStyle}>צבע ראשי</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="color"
                      id="primaryColor"
                      name="designSettings.primaryColor"
                      value={formData.designSettings.primaryColor}
                      onChange={handleChange}
                      style={{ width: '3rem', height: '2.625rem', borderRadius: '0.5rem', border: 'none' }}
                    />
                    <input
                      type="text"
                      value={formData.designSettings.primaryColor}
                      name="designSettings.primaryColor"
                      onChange={handleChange}
                      style={{ ...inputStyle, flex: 1 }}
                    />
                  </div>
                </div>
                
                <div style={fieldGroupStyle}>
                  <label htmlFor="secondaryColor" style={labelStyle}>צבע משני</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="color"
                      id="secondaryColor"
                      name="designSettings.secondaryColor"
                      value={formData.designSettings.secondaryColor}
                      onChange={handleChange}
                      style={{ width: '3rem', height: '2.625rem', borderRadius: '0.5rem', border: 'none' }}
                    />
                    <input
                      type="text"
                      value={formData.designSettings.secondaryColor}
                      name="designSettings.secondaryColor"
                      onChange={handleChange}
                      style={{ ...inputStyle, flex: 1 }}
                    />
                  </div>
                </div>
                
                <div style={fieldGroupStyle}>
                  <label htmlFor="font" style={labelStyle}>גופן</label>
                  <select
                    id="font"
                    name="designSettings.font"
                    value={formData.designSettings.font}
                    onChange={handleChange}
                    style={selectStyle}
                  >
                    {fontOptions.map(font => (
                      <option key={font} value={font}>{font}</option>
                    ))}
                  </select>
                </div>
                
                <div style={fieldGroupStyle}>
                  <label htmlFor="logo" style={labelStyle}>לוגו אירוע</label>
                  <input
                    type="file"
                    id="logo"
                    name="logo"
                    ref={fileInputRef}
                    onChange={handleLogoChange}
                    accept="image/*"
                    style={{ display: 'none' }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                    {logoPreview && (
                      <div style={{ maxWidth: '200px', borderRadius: '0.5rem', overflow: 'hidden' }}>
                        <img src={logoPreview} alt="תצוגה מקדימה של הלוגו" style={{ width: '100%', height: 'auto' }} />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        ...inputStyle,
                        background: '#2196F3',
                        color: 'white',
                        border: 'none',
                        cursor: 'pointer',
                        textAlign: 'center'
                      }}
                    >
                      בחר תמונת לוגו
                    </button>
                  </div>
                </div>
              </div>
            )}
            
            {error && (
              <div style={{ 
                color: '#F00', 
                fontSize: '1rem', 
                fontFamily: 'Assistant',
                textAlign: 'center',
                marginTop: '1rem'
              }}>
                {error}
              </div>
            )}
            
            {/* Action Buttons */}
            <div style={buttonContainerStyle} className="button-container">
              <button 
                type="button" 
                onClick={onClose}
                style={cancelButtonStyle}
                className="action-button"
                disabled={isSubmitting}
              >
                ביטול
              </button>
              <button 
                type="submit" 
                style={createButtonStyle}
                className="action-button"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'יוצר...' : 'צור אירוע'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default EventModal; 