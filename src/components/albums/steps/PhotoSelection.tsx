import React, { useState, useEffect } from 'react';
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
  goToStep?: (stepIndex: number) => void;
}

const PhotoSelection: React.FC<PhotoSelectionProps> = ({ albumSettings, updateSettings, events }) => {
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [eventPhotos, setEventPhotos] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectionCount, setSelectionCount] = useState(0);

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
          setSelectionCount(initialPhotos.length);
        } else {
          setSelectionCount(albumSettings.photos.length);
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
      setSelectionCount(prevCount => prevCount - 1);
    } else {
      // Otherwise add it
      const updatedPhotos = [...albumSettings.photos, {
        id: photo.id,
        imageData: photo.imageData
      }];
      updateSettings({ photos: updatedPhotos });
      setSelectionCount(prevCount => prevCount + 1);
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
    setSelectionCount(prevCount => prevCount - 1);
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
    selectionInfo: {
      backgroundColor: '#e8f5e9',
      padding: '15px',
      borderRadius: '8px',
      marginBottom: '20px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    },
    selectionCount: {
      fontWeight: 'bold' as const,
      color: '#2e7d32'
    },
    uploadSection: {
      display: 'flex',
      alignItems: 'center',
      marginBottom: '20px',
      justifyContent: 'space-between'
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
    photosGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
      gap: '15px',
      marginTop: '20px'
    },
    photoContainer: {
      border: '2px solid transparent',
      borderRadius: '8px',
      overflow: 'hidden',
      position: 'relative' as const,
      cursor: 'grab',
      backgroundColor: '#f5f5f5',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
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
      backgroundColor: '#f5f5f5',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      transition: 'all 0.2s ease'
    },
    photoItemHover: {
      transform: 'translateY(-3px)',
      boxShadow: '0 4px 8px rgba(0,0,0,0.15)'
    },
    selectedPhotoItem: {
      border: '2px solid #4caf50',
      boxShadow: '0 0 0 2px rgba(76, 175, 80, 0.5), 0 4px 8px rgba(0,0,0,0.15)'
    },
    photo: {
      width: '100%',
      height: '150px',
      objectFit: 'cover' as const,
      display: 'block'
    },
    checkboxContainer: {
      position: 'absolute' as const,
      top: '10px',
      right: '10px',
      width: '24px',
      height: '24px',
      borderRadius: '50%',
      backgroundColor: '#fff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
      border: '1px solid #ddd'
    },
    checkbox: {
      width: '20px',
      height: '20px',
      opacity: 0,
      position: 'absolute' as const,
      cursor: 'pointer'
    },
    checkIcon: {
      position: 'absolute' as const,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 'bold' as const,
      color: '#4caf50',
      fontSize: '16px'
    },
    photoInfo: {
      padding: '8px',
      fontSize: '12px',
      color: '#666',
      backgroundColor: 'rgba(255,255,255,0.9)',
      position: 'absolute' as const,
      bottom: '0',
      left: '0',
      right: '0'
    },
    dragInstructions: {
      marginTop: '15px',
      fontSize: '14px',
      color: '#666',
      fontStyle: 'italic'
    },
    sectionTitle: {
      fontSize: '18px',
      fontWeight: 'bold' as const,
      marginTop: '30px',
      marginBottom: '15px',
      borderBottom: '1px solid #eee',
      paddingBottom: '8px',
      display: 'flex',
      alignItems: 'center'
    },
    sectionIcon: {
      marginRight: '10px',
      color: '#4caf50'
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
    },
    sortOptions: {
      marginLeft: 'auto',
      display: 'flex',
      alignItems: 'center',
      gap: '10px'
    },
    sortSelect: {
      padding: '5px 10px',
      borderRadius: '4px',
      border: '1px solid #ddd'
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3>Select Photos for Your Album</h3>
        <p>Choose photos from your event "{eventName}" live feed gallery.</p>
      </div>

      {/* Selection info bar */}
      <div style={styles.selectionInfo}>
        <div>
          <span style={styles.selectionCount}>{selectionCount} photos</span> selected for your album
        </div>
        {selectionCount > 0 && (
          <button 
            onClick={() => {
              updateSettings({ photos: [] });
              setSelectionCount(0);
            }}
            style={{
              padding: '5px 10px',
              backgroundColor: '#f5f5f5',
              border: '1px solid #ddd',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Clear Selection
          </button>
        )}
      </div>
      
      {/* Event Photos Grid Section */}
      <div style={styles.sectionTitle}>
        <span style={styles.sectionIcon}>📷</span> Available Event Photos
        <div style={styles.sortOptions}>
          <label htmlFor="sortPhotos">Sort by:</label>
          <select 
            id="sortPhotos" 
            style={styles.sortSelect}
            defaultValue="newest"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>
      
      {isLoading ? (
        <div style={styles.loadingState}>Loading event photos...</div>
      ) : error ? (
        <div style={styles.emptyState}>{error}</div>
      ) : eventPhotos.length === 0 ? (
        <div style={styles.emptyState}>
          <p>No photos found for this event. Photos from the live feed gallery will appear here.</p>
        </div>
      ) : (
        <div style={styles.photosGrid}>
          {eventPhotos.map((photo) => {
            const isSelected = isPhotoSelected(photo.id);
            return (
              <div
                key={photo.id}
                style={{
                  ...styles.photoItem,
                  ...(isSelected ? styles.selectedPhotoItem : {})
                }}
                onClick={() => handlePhotoSelect(photo)}
              >
                <img 
                  src={photo.imageData} 
                  alt={`Photo by ${photo.guestName}`}
                  style={styles.photo}
                />
                
                {/* Checkbox overlay */}
                <div style={styles.checkboxContainer}>
                  <input 
                    type="checkbox" 
                    checked={isSelected}
                    onChange={() => handlePhotoSelect(photo)}
                    style={styles.checkbox}
                  />
                  {isSelected && (
                    <span style={styles.checkIcon}>✓</span>
                  )}
                </div>
                
                <div style={styles.photoInfo}>
                  By: {photo.guestName || 'Anonymous'}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Photos for Album */}
      {selectionCount > 0 && (
        <>
          <div style={styles.sectionTitle}>
            <span style={styles.sectionIcon}>📚</span> Arrange Your Selected Photos
          </div>

          <p>Drag and drop to reorder how photos will appear in your album:</p>
          
          <div style={styles.uploadSection}>
            <button 
              style={styles.deleteButton}
              onClick={handleDeletePhoto}
            >
              Remove Selected
            </button>
          </div>
          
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
                <div style={{
                  position: 'absolute',
                  bottom: '10px',
                  left: '10px',
                  backgroundColor: 'rgba(0,0,0,0.7)',
                  color: 'white',
                  padding: '4px 8px',
                  borderRadius: '12px',
                  fontSize: '12px'
                }}>
                  #{index + 1}
                </div>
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