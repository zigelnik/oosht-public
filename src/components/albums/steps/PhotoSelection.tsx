import React, { useState, useRef, useEffect } from 'react';
import { AlbumSettings } from '../AlbumCreationWizard';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';

interface Post {
  id: string;
  content: string;
  guestName: string;
  eventId: string;
  createdAt: any;
  type: string;
  imageData?: string;
  status: string;
}

interface PhotoSelectionProps {
  events: any[];
  albumSettings: AlbumSettings;
  updateSettings: (settings: Partial<AlbumSettings>) => void;
}

const PhotoSelection: React.FC<PhotoSelectionProps> = ({ albumSettings, updateSettings, events }) => {
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [eventPhotos, setEventPhotos] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch photos for the selected event
  useEffect(() => {
    if (!albumSettings.eventId) return;
    
    const fetchEventPhotos = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        // Query posts collection for image posts from this event
        const postsRef = collection(db, 'posts');
        const postsQuery = query(
          postsRef,
          where('eventId', '==', albumSettings.eventId),
          where('type', '==', 'image'),
          where('status', '==', 'approved'),
          orderBy('createdAt', 'desc')
        );
        
        const querySnapshot = await getDocs(postsQuery);
        const photos: Post[] = [];
        
        querySnapshot.forEach((doc) => {
          const data = doc.data() as Post;
          photos.push({
            ...data,
            id: doc.id
          });
        });
        
        setEventPhotos(photos);
        
        // If we have existing photo references in albumSettings, don't auto-select photos
        // This keeps the user's selections when in edit mode
        if (albumSettings.photos.length === 0 && photos.length > 0) {
          // If no photos are selected yet, automatically select first 5 photos (or all if less than 5)
          const initialPhotos = photos.slice(0, Math.min(5, photos.length)).map(photo => ({
            id: photo.id,
            imageData: photo.imageData || ''
          }));
          updateSettings({ photos: initialPhotos });
        }
      } catch (err) {
        console.error('Error fetching event photos:', err);
        setError('Failed to load photos from event');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchEventPhotos();
  }, [albumSettings.eventId]);

  // Check if a photo is already selected
  const isPhotoSelected = (postId: string) => {
    return albumSettings.photos.some(photo => photo.id === postId);
  };

  // Handle photo selection from event photos
  const handlePhotoSelect = (photo: Post) => {
    if (!photo.imageData) return;
    
    // If already selected, remove it
    if (isPhotoSelected(photo.id)) {
      const updatedPhotos = albumSettings.photos.filter(p => p.id !== photo.id);
      updateSettings({ photos: updatedPhotos });
    } else {
      // Otherwise add it
      const updatedPhotos = [...albumSettings.photos, {
        id: photo.id,
        imageData: photo.imageData
      }];
      updateSettings({ photos: updatedPhotos });
    }
  };

  // Handle file upload (for additional photos)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const newPhotos = [...albumSettings.photos];
    
    // Convert selected files to data URLs
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target && typeof event.target.result === 'string') {
          // Create a unique ID for uploaded photos
          const uniqueId = `uploaded_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
          newPhotos.push({
            id: uniqueId, 
            imageData: event.target.result
          });
          updateSettings({ photos: newPhotos });
        }
      };
      reader.readAsDataURL(file);
    });
    
    // Clear the input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Handle photo selection in album
  const handlePhotoClick = (index: number) => {
    setSelectedPhotoIndex(index);
  };

  // Handle photo deletion from album
  const handleDeletePhoto = () => {
    if (selectedPhotoIndex === null) return;
    
    const newPhotos = [...albumSettings.photos];
    newPhotos.splice(selectedPhotoIndex, 1);
    updateSettings({ photos: newPhotos });
    setSelectedPhotoIndex(null);
  };

  // Handle photo reordering (drag start)
  const handleDragStart = (index: number) => {
    setDraggingIndex(index);
  };

  // Handle photo reordering (drag over)
  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggingIndex === null || draggingIndex === index) return;
    
    const newPhotos = [...albumSettings.photos];
    const draggedPhoto = newPhotos[draggingIndex];
    
    // Remove the dragged photo
    newPhotos.splice(draggingIndex, 1);
    // Insert it at the new position
    newPhotos.splice(index, 0, draggedPhoto);
    
    updateSettings({ photos: newPhotos });
    setDraggingIndex(index);
  };

  // Handle drag end
  const handleDragEnd = () => {
    setDraggingIndex(null);
  };

  // Get event name
  const eventName = events.find(e => e.id === albumSettings.eventId)?.name || 'Unknown Event';

  // Styles
  const styles = {
    container: {
      marginBottom: '30px'
    },
    header: {
      marginBottom: '20px'
    },
    uploadSection: {
      display: 'flex',
      alignItems: 'center',
      marginBottom: '20px'
    },
    uploadButton: {
      padding: '10px 16px',
      backgroundColor: '#4caf50',
      color: 'white',
      border: 'none',
      borderRadius: '4px',
      cursor: 'pointer',
      marginRight: '10px',
      fontWeight: 'bold' as const
    },
    deleteButton: {
      padding: '10px 16px',
      backgroundColor: '#f44336',
      color: 'white',
      border: 'none',
      borderRadius: '4px',
      cursor: 'pointer',
      fontWeight: 'bold' as const,
      opacity: selectedPhotoIndex === null ? 0.5 : 1,
      pointerEvents: selectedPhotoIndex === null ? 'none' as const : 'auto' as const
    },
    hiddenInput: {
      display: 'none'
    },
    photosGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
      gap: '15px',
      marginTop: '20px'
    },
    photoContainer: {
      border: '2px solid transparent',
      borderRadius: '8px',
      overflow: 'hidden',
      position: 'relative' as const,
      cursor: 'grab',
      backgroundColor: '#f5f5f5'
    },
    selectedPhoto: {
      border: '2px solid #4caf50'
    },
    photoItem: {
      border: '2px solid transparent',
      borderRadius: '8px',
      overflow: 'hidden',
      cursor: 'pointer',
      position: 'relative' as const,
      backgroundColor: '#f5f5f5'
    },
    selectedPhotoItem: {
      border: '2px solid #4caf50',
      boxShadow: '0 0 0 2px rgba(76, 175, 80, 0.5)'
    },
    photo: {
      width: '100%',
      height: '150px',
      objectFit: 'cover' as const,
      display: 'block'
    },
    checkIcon: {
      position: 'absolute' as const,
      top: '8px',
      right: '8px',
      width: '24px',
      height: '24px',
      borderRadius: '50%',
      backgroundColor: '#4caf50',
      color: 'white',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 'bold' as const
    },
    dragInstructions: {
      marginTop: '15px',
      fontSize: '14px',
      color: '#666',
      fontStyle: 'italic'
    },
    sectionTitle: {
      fontSize: '16px',
      fontWeight: 'bold' as const,
      marginTop: '30px',
      marginBottom: '15px',
      borderBottom: '1px solid #eee',
      paddingBottom: '8px'
    },
    emptyState: {
      textAlign: 'center' as const,
      padding: '40px',
      backgroundColor: '#f9f9f9',
      borderRadius: '8px',
      color: '#666'
    },
    loadingState: {
      textAlign: 'center' as const,
      padding: '20px'
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3>Select and Arrange Photos</h3>
        <p>Choose photos from your event "{eventName}" or upload your own.</p>
      </div>

      {/* Event Photos Section */}
      <div style={styles.sectionTitle}>Event Photos</div>
      
      {isLoading ? (
        <div style={styles.loadingState}>Loading event photos...</div>
      ) : error ? (
        <div style={styles.emptyState}>{error}</div>
      ) : eventPhotos.length === 0 ? (
        <div style={styles.emptyState}>
          <p>No photos found for this event. You can upload your own photos below.</p>
        </div>
      ) : (
        <div style={styles.photosGrid}>
          {eventPhotos.map((photo) => (
            <div
              key={photo.id}
              style={{
                ...styles.photoItem,
                ...(isPhotoSelected(photo.id) ? styles.selectedPhotoItem : {})
              }}
              onClick={() => handlePhotoSelect(photo)}
            >
              <img 
                src={photo.imageData} 
                alt={`Photo by ${photo.guestName}`}
                style={styles.photo}
              />
              {isPhotoSelected(photo.id) && (
                <div style={styles.checkIcon}>✓</div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload Additional Photos */}
      <div style={styles.sectionTitle}>Additional Photos</div>
      
      <div style={styles.uploadSection}>
        <button 
          style={styles.uploadButton}
          onClick={() => fileInputRef.current?.click()}
        >
          Upload Additional Photos
        </button>
        <input 
          type="file" 
          ref={fileInputRef}
          style={styles.hiddenInput}
          onChange={handleFileChange}
          accept="image/*"
          multiple
        />
        
        <button 
          style={styles.deleteButton}
          onClick={handleDeletePhoto}
        >
          Remove Selected
        </button>
      </div>

      {/* Selected Photos for Album */}
      <div style={styles.sectionTitle}>Photos in Your Album ({albumSettings.photos.length})</div>

      {albumSettings.photos.length === 0 ? (
        <div style={styles.emptyState}>
          <p>No photos selected yet. Choose from event photos or upload your own.</p>
        </div>
      ) : (
        <>
          <div style={styles.photosGrid}>
            {albumSettings.photos.map((photo, index) => (
              <div
                key={photo.id}
                style={{
                  ...styles.photoContainer,
                  ...(selectedPhotoIndex === index ? styles.selectedPhoto : {})
                }}
                onClick={() => handlePhotoClick(index)}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
              >
                <img 
                  src={photo.imageData} 
                  alt={`Album photo ${index + 1}`} 
                  style={styles.photo}
                />
              </div>
            ))}
          </div>
          <div style={styles.dragInstructions}>
            * Drag and drop photos to rearrange their order in the album
          </div>
        </>
      )}
    </div>
  );
};

export default PhotoSelection; 