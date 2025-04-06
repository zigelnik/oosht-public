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
import { collection, addDoc, updateDoc, arrayUnion, doc } from 'firebase/firestore';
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
  'Wedding',
  'Birthday',
  'Conference',
  'Corporate',
  'Party',
  'Other'
];

const themeOptions = [
  'Default',
  'Modern',
  'Classic',
  'Elegant',
  'Playful',
  'Minimal'
];

const fontOptions = [
  'Arial, sans-serif',
  'Verdana, sans-serif',
  'Helvetica, sans-serif',
  'Georgia, serif',
  'Times New Roman, serif',
  'Courier New, monospace'
];

const EventModal: React.FC<EventModalProps> = ({ isOpen, onClose, onEventCreated }) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<EventFormData>({
    name: '',
    date: '',
    type: 'Wedding', // Default value
    location: '',
    designSettings: {
      theme: 'Default',
      primaryColor: '#4CAF50',
      secondaryColor: '#2196F3',
      font: 'Arial, sans-serif',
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
      const fileReader = new FileReader();
      fileReader.onloadend = () => {
        setLogoPreview(fileReader.result as string);
      };
      fileReader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    
    if (!user) {
      setError('You must be logged in to create an event');
      return;
    }
    
    // Validate form data
    if (!formData.name || !formData.date || !formData.type || !formData.location) {
      setError('Please fill out all required fields');
      return;
    }
    
    try {
      setIsSubmitting(true);
      
      // If logo file is selected, upload it to Firebase Storage
      let logoUrl = formData.designSettings.logoUrl;
      if (logoFile) {
        const storage = getStorage();
        const storageRef = ref(storage, `eventLogos/${user.uid}/${Date.now()}_${logoFile.name}`);
        await uploadBytes(storageRef, logoFile);
        logoUrl = await getDownloadURL(storageRef);
      }
      
      // Create event document in 'events' collection
      const eventRef = await addDoc(collection(db, 'events'), {
        name: formData.name,
        date: formData.date,
        type: formData.type,
        location: formData.location,
        userId: user.uid,
        createdAt: serverTimestamp(),
        designSettings: {
          ...formData.designSettings,
          logoUrl
        }
      });
      
      // Update user document to add this event to their events array
      const userRef = doc(db, 'users', user.uid);
      
      // Use a different approach that works whether or not the array exists yet
      try {
        // First try to update assuming the array exists
        await updateDoc(userRef, {
          events: arrayUnion(eventRef.id)
        });
      } catch (error) {
        // If that fails, set the events field with a new array containing just this event
        await updateDoc(userRef, {
          events: [eventRef.id]
        });
      }
      
      setSuccess(true);
      setFormData({
        name: '',
        date: '',
        type: 'Wedding',
        location: '',
        designSettings: {
          theme: 'Default',
          primaryColor: '#4CAF50',
          secondaryColor: '#2196F3',
          font: 'Arial, sans-serif',
          logoUrl: '',
        }
      });
      setLogoFile(null);
      setLogoPreview('');
      
      // Call the callback if provided to refresh the events list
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
    zIndex: 1000
  };

  const modalContentStyle: React.CSSProperties = {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    maxWidth: '500px',
    width: '100%',
    boxShadow: '0 4px 8px rgba(0, 0, 0, 0.2)'
  };

  const formGroupStyle: React.CSSProperties = {
    marginBottom: '15px'
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    fontSize: '16px'
  };

  const buttonStyle: React.CSSProperties = {
    padding: '10px 20px',
    backgroundColor: '#4CAF50',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    marginRight: '10px',
    fontSize: '16px'
  };

  const cancelButtonStyle: React.CSSProperties = {
    ...buttonStyle,
    backgroundColor: '#f44336'
  };

  const toggleButtonStyle: React.CSSProperties = {
    padding: '8px 16px',
    backgroundColor: '#2196F3',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    marginTop: '5px',
    marginBottom: '15px',
    fontSize: '14px',
    display: 'inline-block'
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div 
        style={modalContentStyle}
        onClick={e => e.stopPropagation()} // Prevent closing when clicking inside modal
      >
        <h2>Create New Event</h2>
        
        {success ? (
          <div style={{ color: 'green', marginBottom: '15px' }}>
            Event created successfully!
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={formGroupStyle}>
              <label htmlFor="name">Event Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                style={inputStyle}
                placeholder="Enter event name"
                required
              />
            </div>
            
            <div style={formGroupStyle}>
              <label htmlFor="date">Event Date</label>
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
            
            <div style={formGroupStyle}>
              <label htmlFor="type">Event Type</label>
              <select
                id="type"
                name="type"
                value={formData.type}
                onChange={handleChange}
                style={inputStyle}
                required
              >
                {eventTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            
            <div style={formGroupStyle}>
              <label htmlFor="location">Event Location</label>
              <input
                type="text"
                id="location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                style={inputStyle}
                placeholder="Enter event location"
                required
              />
            </div>

            <button 
              type="button" 
              onClick={() => setShowDesignSettings(!showDesignSettings)}
              style={toggleButtonStyle}
            >
              {showDesignSettings ? 'Hide Design Settings' : 'Customize Design Settings (Optional)'}
            </button>

            {showDesignSettings && (
              <>
                <h3 style={{ marginTop: '10px', marginBottom: '10px' }}>Design Settings</h3>
                
                <div style={formGroupStyle}>
                  <label htmlFor="theme">Theme</label>
                  <select
                    id="theme"
                    name="designSettings.theme"
                    value={formData.designSettings.theme}
                    onChange={handleChange}
                    style={inputStyle}
                  >
                    {themeOptions.map(theme => (
                      <option key={theme} value={theme}>{theme}</option>
                    ))}
                  </select>
                </div>
                
                <div style={formGroupStyle}>
                  <label htmlFor="primaryColor">Primary Color</label>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <input
                      type="color"
                      id="primaryColor"
                      name="designSettings.primaryColor"
                      value={formData.designSettings.primaryColor}
                      onChange={handleChange}
                      style={{ marginRight: '10px', width: '50px', height: '40px' }}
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
                
                <div style={formGroupStyle}>
                  <label htmlFor="secondaryColor">Secondary Color</label>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <input
                      type="color"
                      id="secondaryColor"
                      name="designSettings.secondaryColor"
                      value={formData.designSettings.secondaryColor}
                      onChange={handleChange}
                      style={{ marginRight: '10px', width: '50px', height: '40px' }}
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
                
                <div style={formGroupStyle}>
                  <label htmlFor="font">Font</label>
                  <select
                    id="font"
                    name="designSettings.font"
                    value={formData.designSettings.font}
                    onChange={handleChange}
                    style={inputStyle}
                  >
                    {fontOptions.map(font => (
                      <option key={font} value={font}>{font}</option>
                    ))}
                  </select>
                </div>
                
                <div style={formGroupStyle}>
                  <label htmlFor="logo">Event Logo</label>
                  <input
                    type="file"
                    id="logo"
                    name="logo"
                    ref={fileInputRef}
                    onChange={handleLogoChange}
                    accept="image/*"
                    style={{ display: 'none' }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    {logoPreview && (
                      <div style={{ marginBottom: '10px', maxWidth: '200px' }}>
                        <img src={logoPreview} alt="Logo preview" style={{ width: '100%' }} />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      style={{ ...buttonStyle, backgroundColor: '#2196F3', marginTop: '10px' }}
                    >
                      Select Logo Image
                    </button>
                  </div>
                </div>
              </>
            )}
            
            {error && (
              <div style={{ color: 'red', marginBottom: '15px' }}>
                {error}
              </div>
            )}
            
            <div>
              <button 
                type="submit" 
                style={{...buttonStyle, opacity: isSubmitting ? 0.7 : 1}}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Creating...' : 'Create Event'}
              </button>
              <button 
                type="button" 
                onClick={onClose}
                style={cancelButtonStyle}
                disabled={isSubmitting}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default EventModal; 