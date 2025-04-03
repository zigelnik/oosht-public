import React, { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { db } from '@/lib/firebaseConfig';
import { collection, addDoc, updateDoc, arrayUnion, doc } from 'firebase/firestore';
import { serverTimestamp } from 'firebase/firestore';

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
}

const eventTypes = [
  'Wedding',
  'Birthday',
  'Conference',
  'Corporate',
  'Party',
  'Other'
];

const EventModal: React.FC<EventModalProps> = ({ isOpen, onClose, onEventCreated }) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<EventFormData>({
    name: '',
    date: '',
    type: 'Wedding', // Default value
    location: ''
  });
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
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
      setError('Please fill out all fields');
      return;
    }
    
    try {
      setIsSubmitting(true);
      
      // Create event document in 'events' collection
      const eventRef = await addDoc(collection(db, 'events'), {
        name: formData.name,
        date: formData.date,
        type: formData.type,
        location: formData.location,
        userId: user.uid,
        createdAt: serverTimestamp()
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
        location: ''
      });
      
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
            
            {error && (
              <div style={{ color: 'red', marginBottom: '15px' }}>
                {error}
              </div>
            )}
            
            <div>
              <button 
                type="submit" 
                style={buttonStyle}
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