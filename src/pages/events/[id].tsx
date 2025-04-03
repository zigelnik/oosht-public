import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/hooks/useAuth';
import AppLayout from '@/components/layouts/AppLayout';
import { db } from '@/lib/firebaseConfig';
import { doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

interface EventData {
  id: string;
  name: string;
  date: string;
  type: string;
  location: string;
  userId: string;
  createdAt: any;
  liveFeedUrl?: string;
  designSettings?: {
    theme: string;
    primaryColor: string;
    secondaryColor: string;
    font: string;
    logoUrl: string;
  };
}

type TabType = 'general' | 'appearance' | 'moderation' | 'collaborators';

const EventPage = () => {
  const router = useRouter();
  const { id } = router.query;
  const { user, loading } = useAuth();
  const [event, setEvent] = useState<EventData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('general');
  const [formData, setFormData] = useState({
    name: '',
    date: '',
    type: '',
    location: '',
    designSettings: {
      theme: 'Default',
      primaryColor: '#4CAF50',
      secondaryColor: '#2196F3',
      font: 'Arial, sans-serif',
      logoUrl: '',
    }
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>('');

  // Event types for the dropdown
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

  // Generate liveFeedUrl using a function to ensure it's available server-side
  const getLiveFeedUrl = () => {
    if (typeof window !== 'undefined' && id) {
      return `${window.location.origin}/live/${id}`;
    }
    return '';
  };

  // Fetch event data when component mounts or ID changes
  useEffect(() => {
    if (id && user && !loading) {
      fetchEventData();
    }
  }, [id, user, loading]);

  const fetchEventData = async () => {
    if (!id) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const eventDocRef = doc(db, 'events', id as string);
      const eventDoc = await getDoc(eventDocRef);
      
      if (!eventDoc.exists()) {
        setError('Event not found');
        setIsLoading(false);
        return;
      }
      
      const eventData = eventDoc.data();
      
      // Check if the event belongs to the current user
      if (eventData.userId !== user?.uid) {
        setError('You do not have permission to view this event');
        setIsLoading(false);
        return;
      }
      
      const fullEventData: EventData = {
        id: eventDoc.id,
        name: eventData.name,
        date: eventData.date,
        type: eventData.type,
        location: eventData.location,
        userId: eventData.userId,
        createdAt: eventData.createdAt,
        liveFeedUrl: eventData.liveFeedUrl || getLiveFeedUrl(),
        designSettings: eventData.designSettings || {
          theme: 'Default',
          primaryColor: '#4CAF50',
          secondaryColor: '#2196F3',
          font: 'Arial, sans-serif',
          logoUrl: '',
        }
      };
      
      setEvent(fullEventData);
      setFormData({
        name: fullEventData.name,
        date: fullEventData.date,
        type: fullEventData.type,
        location: fullEventData.location,
        designSettings: fullEventData.designSettings || {
          theme: 'Default',
          primaryColor: '#4CAF50',
          secondaryColor: '#2196F3',
          font: 'Arial, sans-serif',
          logoUrl: '',
        }
      });
      
      if (fullEventData.designSettings?.logoUrl) {
        setLogoPreview(fullEventData.designSettings.logoUrl);
      }
      
      // If liveFeedUrl doesn't exist in the document, save it
      if (!eventData.liveFeedUrl) {
        updateQrUrl(fullEventData.liveFeedUrl as string);
      }
      
    } catch (err: any) {
      console.error('Error fetching event:', err);
      setError('Failed to load event details');
    } finally {
      setIsLoading(false);
    }
  };

  // Function to update QR URL in the database
  const updateQrUrl = async (url: string) => {
    if (!id || !user) return;
    
    try {
      const eventDocRef = doc(db, 'events', id as string);
      await updateDoc(eventDocRef, {
        liveFeedUrl: url
      });
    } catch (err: any) {
      console.error('Error updating QR URL:', err);
      // Non-critical error, don't show to user
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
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
    if (!id || !user) return;
    
    // Validate form data
    if (!formData.name || !formData.date || !formData.type || !formData.location) {
      setError('Please fill out all required fields');
      return;
    }
    
    setIsSaving(true);
    setError(null);
    
    try {
      const eventDocRef = doc(db, 'events', id as string);
      
      // If logo file is selected, upload it to Firebase Storage
      let logoUrl = formData.designSettings.logoUrl;
      if (logoFile) {
        const storage = getStorage();
        const storageRef = ref(storage, `eventLogos/${user.uid}/${Date.now()}_${logoFile.name}`);
        await uploadBytes(storageRef, logoFile);
        logoUrl = await getDownloadURL(storageRef);
      }
      
      await updateDoc(eventDocRef, {
        name: formData.name,
        date: formData.date,
        type: formData.type,
        location: formData.location,
        liveFeedUrl: event?.liveFeedUrl || getLiveFeedUrl(),
        designSettings: {
          ...formData.designSettings,
          logoUrl
        }
        // Don't update userId or createdAt
      });
      
      // Update local state
      if (event) {
        setEvent({
          ...event,
          name: formData.name,
          date: formData.date,
          type: formData.type,
          location: formData.location,
          designSettings: {
            ...formData.designSettings,
            logoUrl
          }
        });
      }
      
      setIsEditing(false);
      setLogoFile(null);
      
    } catch (err: any) {
      console.error('Error updating event:', err);
      setError('Failed to update event');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !user || !window.confirm('Are you sure you want to delete this event?')) return;
    
    setIsDeleting(true);
    
    try {
      // Delete the event document
      await deleteDoc(doc(db, 'events', id as string));
      
      // Navigate back to events page
      router.push('/events');
      
    } catch (err: any) {
      console.error('Error deleting event:', err);
      setError('Failed to delete event');
      setIsDeleting(false);
    }
  };

  // Auth check
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return <div>Loading...</div>;
  }

  // Styles
  const containerStyle: React.CSSProperties = {
    padding: '20px',
    maxWidth: '800px',
    margin: '0 auto'
  };

  const cardStyle: React.CSSProperties = {
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    padding: '25px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    backgroundColor: 'white',
    marginTop: '20px'
  };

  const tabsContainerStyle: React.CSSProperties = {
    display: 'flex',
    borderBottom: '1px solid #ddd',
    marginBottom: '20px'
  };

  const tabStyle: React.CSSProperties = {
    padding: '10px 20px',
    cursor: 'pointer',
    borderBottom: '2px solid transparent',
    fontWeight: 'normal',
    transition: 'all 0.3s',
    marginRight: '10px'
  };

  const activeTabStyle: React.CSSProperties = {
    ...tabStyle,
    borderBottom: '2px solid #4CAF50',
    fontWeight: 'bold',
    color: '#4CAF50'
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

  const renderTabContent = () => {
    if (!isEditing) {
      // Display view for the selected tab
      switch (activeTab) {
        case 'general':
          return (
            <div>
              <div style={{ marginBottom: '15px' }}>
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{ width: '120px', fontWeight: 'bold' }}>Event Name:</div>
                  <div>{event?.name}</div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{ width: '120px', fontWeight: 'bold' }}>Date:</div>
                  <div>{event?.date && new Date(event.date).toLocaleDateString()}</div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{ width: '120px', fontWeight: 'bold' }}>Type:</div>
                  <div>{event?.type}</div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{ width: '120px', fontWeight: 'bold' }}>Location:</div>
                  <div>{event?.location}</div>
                </div>
              </div>
            </div>
          );
        case 'appearance':
          return (
            <div>
              <div style={{ marginBottom: '15px' }}>
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{ width: '120px', fontWeight: 'bold' }}>Theme:</div>
                  <div>{event?.designSettings?.theme || 'Default'}</div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{ width: '120px', fontWeight: 'bold' }}>Colors:</div>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <div 
                      style={{ 
                        width: '24px', 
                        height: '24px', 
                        backgroundColor: event?.designSettings?.primaryColor || '#4CAF50',
                        borderRadius: '4px',
                        marginRight: '10px'
                      }} 
                    />
                    <div 
                      style={{ 
                        width: '24px', 
                        height: '24px', 
                        backgroundColor: event?.designSettings?.secondaryColor || '#2196F3',
                        borderRadius: '4px'
                      }} 
                    />
                  </div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{ width: '120px', fontWeight: 'bold' }}>Font:</div>
                  <div>{event?.designSettings?.font?.split(',')[0] || 'Arial'}</div>
                </div>
                
                {event?.designSettings?.logoUrl && (
                  <div>
                    <div style={{ width: '120px', fontWeight: 'bold', marginBottom: '5px' }}>Logo:</div>
                    <div style={{ maxWidth: '200px' }}>
                      <img 
                        src={event.designSettings.logoUrl} 
                        alt="Event logo" 
                        style={{ width: '100%', borderRadius: '4px' }} 
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        case 'moderation':
          return (
            <div style={{ padding: '30px', textAlign: 'center', color: '#666' }}>
              Moderation features coming soon
            </div>
          );
        case 'collaborators':
          return (
            <div style={{ padding: '30px', textAlign: 'center', color: '#666' }}>
              Collaborator management coming soon
            </div>
          );
        default:
          return null;
      }
    } else {
      // Edit view for the selected tab
      switch (activeTab) {
        case 'general':
          return (
            <div>
              <div style={formGroupStyle}>
                <label htmlFor="name">Event Name</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  style={inputStyle}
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
                  onChange={handleInputChange}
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
                  onChange={handleInputChange}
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
                  onChange={handleInputChange}
                  style={inputStyle}
                  required
                />
              </div>
            </div>
          );
        case 'appearance':
          return (
            <div>
              <div style={formGroupStyle}>
                <label htmlFor="theme">Theme</label>
                <select
                  id="theme"
                  name="designSettings.theme"
                  value={formData.designSettings.theme}
                  onChange={handleInputChange}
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
                    onChange={handleInputChange}
                    style={{ marginRight: '10px', width: '50px', height: '40px' }}
                  />
                  <input
                    type="text"
                    value={formData.designSettings.primaryColor}
                    name="designSettings.primaryColor"
                    onChange={handleInputChange}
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
                    onChange={handleInputChange}
                    style={{ marginRight: '10px', width: '50px', height: '40px' }}
                  />
                  <input
                    type="text"
                    value={formData.designSettings.secondaryColor}
                    name="designSettings.secondaryColor"
                    onChange={handleInputChange}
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
                  onChange={handleInputChange}
                  style={inputStyle}
                >
                  {fontOptions.map(font => (
                    <option key={font} value={font}>{font.split(',')[0]}</option>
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
                  {(logoPreview || formData.designSettings.logoUrl) && (
                    <div style={{ marginBottom: '10px', maxWidth: '200px' }}>
                      <img 
                        src={logoPreview || formData.designSettings.logoUrl} 
                        alt="Logo preview" 
                        style={{ width: '100%' }} 
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{ padding: '8px 16px', backgroundColor: '#2196F3', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                  >
                    {formData.designSettings.logoUrl ? 'Change Logo' : 'Upload Logo'}
                  </button>
                </div>
              </div>
            </div>
          );
        case 'moderation':
          return (
            <div style={{ padding: '30px', textAlign: 'center', color: '#666' }}>
              Moderation features coming soon
            </div>
          );
        case 'collaborators':
          return (
            <div style={{ padding: '30px', textAlign: 'center', color: '#666' }}>
              Collaborator management coming soon
            </div>
          );
        default:
          return null;
      }
    }
  };

  return (
    <AppLayout>
      <div style={containerStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h1>{event?.name || 'Event Details'}</h1>
          <Link href="/events">
            <button style={{ padding: '8px 16px', backgroundColor: '#607d8b', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
              Back to Events
            </button>
          </Link>
        </div>
        
        {error && (
          <div style={{ padding: '10px', backgroundColor: '#ffebee', color: '#d32f2f', borderRadius: '4px', marginBottom: '20px' }}>
            {error}
          </div>
        )}
        
        {isLoading ? (
          <div>Loading event details...</div>
        ) : !event ? (
          <div>Event not found</div>
        ) : (
          <div style={cardStyle}>
            <div style={tabsContainerStyle}>
              <div 
                style={activeTab === 'general' ? activeTabStyle : tabStyle}
                onClick={() => setActiveTab('general')}
              >
                General
              </div>
              <div 
                style={activeTab === 'appearance' ? activeTabStyle : tabStyle}
                onClick={() => setActiveTab('appearance')}
              >
                Appearance
              </div>
              <div 
                style={activeTab === 'moderation' ? activeTabStyle : tabStyle}
                onClick={() => setActiveTab('moderation')}
              >
                Moderation
              </div>
              <div 
                style={activeTab === 'collaborators' ? activeTabStyle : tabStyle}
                onClick={() => setActiveTab('collaborators')}
              >
                Collaborators
              </div>
            </div>
            
            {isEditing ? (
              <form onSubmit={handleSubmit}>
                {renderTabContent()}
                
                <div style={{ marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '20px' }}>
                  <button 
                    type="submit" 
                    style={{ 
                      padding: '10px 20px', 
                      backgroundColor: '#4CAF50', 
                      color: 'white', 
                      border: 'none', 
                      borderRadius: '4px', 
                      cursor: 'pointer', 
                      marginRight: '10px',
                      opacity: isSaving ? 0.7 : 1
                    }}
                    disabled={isSaving}
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setIsEditing(false)}
                    style={{ 
                      padding: '10px 20px', 
                      backgroundColor: '#f44336', 
                      color: 'white', 
                      border: 'none', 
                      borderRadius: '4px', 
                      cursor: 'pointer' 
                    }}
                    disabled={isSaving}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                {renderTabContent()}
                
                <div style={{ marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '20px', display: 'flex' }}>
                  <button 
                    onClick={() => setIsEditing(true)}
                    style={{ 
                      padding: '10px 20px', 
                      backgroundColor: '#2196F3', 
                      color: 'white', 
                      border: 'none', 
                      borderRadius: '4px', 
                      cursor: 'pointer', 
                      marginRight: '10px' 
                    }}
                  >
                    Edit {activeTab === 'general' ? 'Event' : activeTab === 'appearance' ? 'Appearance' : activeTab}
                  </button>
                  {activeTab === 'general' && (
                    <button 
                      onClick={handleDelete}
                      style={{ 
                        padding: '10px 20px', 
                        backgroundColor: '#f44336', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '4px', 
                        cursor: 'pointer',
                        opacity: isDeleting ? 0.7 : 1
                      }}
                      disabled={isDeleting}
                    >
                      {isDeleting ? 'Deleting...' : 'Delete Event'}
                    </button>
                  )}
                </div>
              </>
            )}
            
            <div style={{ marginTop: '30px', borderTop: '1px solid #eee', paddingTop: '15px' }}>
              <h3>Live Feed</h3>
              <p>Share this link with your guests:</p>
              <div style={{ 
                padding: '10px', 
                backgroundColor: '#f5f5f5', 
                borderRadius: '4px',
                marginBottom: '15px',
                wordBreak: 'break-all'
              }}>
                {event.liveFeedUrl}
              </div>
              
              <div style={{ display: 'flex', marginBottom: '15px' }}>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(event.liveFeedUrl || '');
                    alert('Link copied to clipboard!');
                  }}
                  style={{ 
                    padding: '8px 16px', 
                    backgroundColor: '#607d8b', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: '4px', 
                    cursor: 'pointer',
                    marginRight: '10px'
                  }}
                >
                  Copy Link
                </button>
                <Link href={`/live/${event.id}`}>
                  <button style={{ 
                    padding: '8px 16px', 
                    backgroundColor: '#4CAF50', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: '4px', 
                    cursor: 'pointer' 
                  }}>
                    View Live Feed
                  </button>
                </Link>
              </div>
              
              <button 
                onClick={() => setShowQRCode(!showQRCode)}
                style={{ 
                  padding: '8px 16px', 
                  backgroundColor: '#9c27b0', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '4px', 
                  cursor: 'pointer' 
                }}
              >
                {showQRCode ? 'Hide QR Code' : 'Show QR Code'}
              </button>
              
              {showQRCode && (
                <div style={{ marginTop: '15px', textAlign: 'center' }}>
                  <QRCodeSVG value={event.liveFeedUrl || ''} size={200} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default EventPage;
