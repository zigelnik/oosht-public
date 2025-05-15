import { useState, useEffect } from 'react';
import { collection, addDoc, serverTimestamp, doc, updateDoc, getDoc, where, query, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { useAuth } from '@/hooks/useAuth';
import EventSelection from './steps/EventSelection';
import StyleSelection from './steps/StyleSelection';
import PhotoSelection from './steps/PhotoSelection';
import AlbumPreview from './steps/AlbumPreview';
import { useRouter } from 'next/router';

// Types
interface Event {
  id: string;
  name: string;
  date: string;
  type: string;
  location: string;
  userId: string;
  createdAt: any;
}

export interface AlbumSettings {
  eventId: string;
  style: string;
  backgroundColor: string;
  fontFamily: string;
  coverTitle: string;
  layout: string;
  coverTexture?: string;  // For the cover texture/background
  coverBorder?: string;   // For the cover border style
  coverShadow?: string;   // For the cover shadow effect
  photos: Array<{
    id: string; // Post ID
    imageData: string; // Base64 image data
  }>;
}

interface AlbumCreationWizardProps {
  events: Event[];
  existingAlbum?: any; // The album data if in edit mode
  preselectedEventId?: string; // Pre-select an event when coming from event page
  editMode?: boolean; // Whether we're in edit mode
}

const AlbumCreationWizard: React.FC<AlbumCreationWizardProps> = ({ 
  events, 
  existingAlbum = null, 
  preselectedEventId = '',
  editMode = false
}) => {
  const { user } = useAuth();
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [albumSettings, setAlbumSettings] = useState<AlbumSettings>({
    eventId: preselectedEventId || '',
    style: 'modern',
    backgroundColor: '#ffffff',
    fontFamily: 'Arial',
    coverTitle: '',
    layout: 'singleFullPage',
    coverTexture: 'linear-gradient(45deg, #f5f5f5, #ffffff)',
    coverBorder: '1px solid #e0e0e0',
    coverShadow: '0 4px 8px rgba(0,0,0,0.1)',
    photos: []
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [albumId, setAlbumId] = useState<string | null>(null);
  const [showPublishOption, setShowPublishOption] = useState(false);
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(false);

  // Function to fetch photos for existing album
  const fetchAlbumPhotos = async (albumData: any) => {
    if (!albumData || !albumData.pages) return;
    
    setIsLoadingPhotos(true);
    try {
      // Extract all photo IDs from all pages
      const photoIds = new Set<string>();
      albumData.pages.forEach((page: any) => {
        if (page.photos && Array.isArray(page.photos)) {
          page.photos.forEach((photo: any) => {
            if (photo.id) {
              photoIds.add(photo.id);
            }
          });
        }
      });

      if (photoIds.size === 0) return;

      // Create an array of promises for fetching photos
      const photoPromises = [];
      const uploadedPhotos = [];

      // Process regular post photos and uploaded photos separately
      for (const photoId of photoIds) {
        if (photoId.startsWith('uploaded_')) {
          // For uploaded photos, we may not have access to the original data
          // Use a transparent pixel as placeholder
          uploadedPhotos.push({
            id: photoId,
            imageData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=' // Transparent pixel
          });
        } else {
          // For regular photos, fetch from posts collection
          photoPromises.push(
            getDoc(doc(db, 'posts', photoId)).then(docSnap => {
              if (docSnap.exists()) {
                const data = docSnap.data();
                return {
                  id: photoId,
                  imageData: data.imageData || ''
                };
              }
              return null;
            })
          );
        }
      }

      // Resolve all photo promises
      const fetchedPhotos = await Promise.all(photoPromises);
      
      // Filter out any null values and combine with uploaded photos
      const validPhotos = fetchedPhotos.filter(photo => photo !== null);
      const allPhotos = [...validPhotos, ...uploadedPhotos];

      // Order photos according to the pages structure
      const orderedPhotos: any[] = [];
      albumData.pages.forEach((page: any) => {
        if (page.photos && Array.isArray(page.photos)) {
          page.photos.forEach((pagePhoto: any) => {
            const matchingPhoto = allPhotos.find(p => p.id === pagePhoto.id);
            if (matchingPhoto) {
              orderedPhotos.push(matchingPhoto);
            }
          });
        }
      });

      // Update album settings with the photos
      setAlbumSettings(prevSettings => ({
        ...prevSettings,
        photos: orderedPhotos
      }));
    } catch (error) {
      console.error('Error fetching album photos:', error);
    } finally {
      setIsLoadingPhotos(false);
    }
  };

  // Initialize with existing album data if in edit mode
  useEffect(() => {
    if (existingAlbum && editMode) {
      // Convert the album document data to albumSettings format
      const settings: Partial<AlbumSettings> = {
        eventId: existingAlbum.eventId || '',
        style: existingAlbum.designSettings?.cover || 'modern',
        backgroundColor: existingAlbum.designSettings?.color || '#ffffff',
        fontFamily: existingAlbum.designSettings?.font || 'Arial',
        coverTitle: existingAlbum.title || '',
        layout: existingAlbum.designSettings?.layout || 'singleFullPage',
        coverTexture: existingAlbum.designSettings?.coverTexture || 'linear-gradient(45deg, #f5f5f5, #ffffff)',
        coverBorder: existingAlbum.designSettings?.coverBorder || '1px solid #e0e0e0',
        coverShadow: existingAlbum.designSettings?.coverShadow || '0 4px 8px rgba(0,0,0,0.1)',
        // Photos will be loaded separately
        photos: [] 
      };

      setAlbumSettings(prevSettings => ({
        ...prevSettings,
        ...settings
      }));

      setAlbumId(existingAlbum.id);

      // Fetch photos for the existing album
      fetchAlbumPhotos(existingAlbum);
    }
  }, [existingAlbum, editMode]);

  // Steps of the album creation process
  const steps = [
    { title: 'Select Event', component: EventSelection },
    { title: 'Choose Style', component: StyleSelection },
    { title: 'Select Photos', component: PhotoSelection },
    { title: 'Finalize Album', component: AlbumPreview }
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // If we're on the last step and the user clicks Next/Finish, show publish options
      setShowPublishOption(true);
    }
  };

  const handleBack = () => {
    if (showPublishOption) {
      setShowPublishOption(false);
    } else if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const updateSettings = (newSettings: Partial<AlbumSettings>) => {
    setAlbumSettings({ ...albumSettings, ...newSettings });
  };

  // Save album to Firestore
  const saveAlbum = async (status: 'draft' | 'published' = 'draft') => {
    if (!user) return;
    
    setIsSaving(true);
    setSaveError(null);
    
    try {
      // Get the event name for the album
      const eventName = events.find(e => e.id === albumSettings.eventId)?.name || '';
      
      // Organize photos by pages based on layout
      const pagesData = [];
      const photos = [...albumSettings.photos];
      
      switch(albumSettings.layout) {
        case 'twoPerPage':
          // Two photos per page
          for (let i = 0; i < photos.length; i += 2) {
            const pagePhotos = [];
            
            // First photo
            if (i < photos.length) {
              pagePhotos.push({
                id: photos[i].id,
                position: 'left',
                isUploaded: photos[i].id.startsWith('uploaded_')
              });
            }
            
            // Second photo
            if (i + 1 < photos.length) {
              pagePhotos.push({
                id: photos[i + 1].id,
                position: 'right',
                isUploaded: photos[i + 1].id.startsWith('uploaded_')
              });
            }
            
            pagesData.push({
              pageNumber: Math.floor(i / 2) + 1,
              photos: pagePhotos
            });
          }
          break;
          
        case 'threePerPage':
          // One large photo with two smaller ones
          for (let i = 0; i < photos.length; i += 3) {
            const pagePhotos = [];
            
            // Main photo
            if (i < photos.length) {
              pagePhotos.push({
                id: photos[i].id,
                position: 'main',
                isUploaded: photos[i].id.startsWith('uploaded_')
              });
            }
            
            // First small photo
            if (i + 1 < photos.length) {
              pagePhotos.push({
                id: photos[i + 1].id,
                position: 'topRight',
                isUploaded: photos[i + 1].id.startsWith('uploaded_')
              });
            }
            
            // Second small photo
            if (i + 2 < photos.length) {
              pagePhotos.push({
                id: photos[i + 2].id,
                position: 'bottomRight',
                isUploaded: photos[i + 2].id.startsWith('uploaded_')
              });
            }
            
            pagesData.push({
              pageNumber: Math.floor(i / 3) + 1,
              photos: pagePhotos
            });
          }
          break;
          
        case 'collage':
          // Four photos per page in collage style
          for (let i = 0; i < photos.length; i += 4) {
            const pagePhotos = [];
            const positions = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];
            
            for (let j = 0; j < 4; j++) {
              if (i + j < photos.length) {
                pagePhotos.push({
                  id: photos[i + j].id,
                  position: positions[j],
                  isUploaded: photos[i + j].id.startsWith('uploaded_')
                });
              }
            }
            
            pagesData.push({
              pageNumber: Math.floor(i / 4) + 1,
              photos: pagePhotos
            });
          }
          break;
          
        case 'singleFullPage':
        default:
          // One photo per page
          photos.forEach((photo, index) => {
            pagesData.push({
              pageNumber: index + 1,
              photos: [{
                id: photo.id,
                position: 'center',
                isUploaded: photo.id.startsWith('uploaded_')
              }]
            });
          });
      }
      
      // Create a structured album object for Firestore
      const albumData = {
        eventId: albumSettings.eventId,
        ownerId: user.uid,
        title: albumSettings.coverTitle || eventName,
        eventName: eventName,
        createdAt: editMode && existingAlbum ? existingAlbum.createdAt : serverTimestamp(),
        lastUpdated: serverTimestamp(),
        status: status, // Add status field here
        designSettings: {
          cover: albumSettings.style,
          layout: albumSettings.layout,
          font: albumSettings.fontFamily,
          color: albumSettings.backgroundColor,
          coverTexture: albumSettings.coverTexture,
          coverBorder: albumSettings.coverBorder,
          coverShadow: albumSettings.coverShadow
        },
        pages: pagesData,
        exportUrls: {
          pdf: '', // To be populated when PDF is generated
          flipbook: '' // To be populated when shared flipbook is created
        },
        uploadedPhotoCount: albumSettings.photos.filter(photo => photo.id.startsWith('uploaded_')).length
      };
      
      let docRef;
      
      if (editMode && albumId) {
        // Update existing album
        const albumRef = doc(db, 'albums', albumId);
        await updateDoc(albumRef, albumData);
        docRef = { id: albumId };
      } else {
        // Add new album to 'albums' collection
        docRef = await addDoc(collection(db, 'albums'), albumData);
        setAlbumId(docRef.id);
      }
      
      // Update success state
      setSaveSuccess(true);
      console.log(`Album ${editMode ? 'updated' : 'saved'} with ID: ${docRef.id} and status: ${status}`);
      
      // Redirect to the albums page
      setTimeout(() => {
        router.push('/albums');
      }, 1500);
      
    } catch (error) {
      console.error('Error saving album:', error);
      setSaveError('Failed to save album. Please try again.');
      setIsSaving(false);
    }
  };

  const CurrentStepComponent = steps[currentStep].component;

  // Handle saving as draft or publishing
  const handleSaveAsDraft = () => {
    saveAlbum('draft');
  };

  const handlePublish = () => {
    saveAlbum('published');
  };

  // Wizard navigation styles
  const wizardStyles = {
    container: {
      border: '1px solid #ddd',
      borderRadius: '8px',
      overflow: 'hidden',
      backgroundColor: '#fff',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    },
    header: {
      padding: '20px',
      borderBottom: '1px solid #ddd',
      backgroundColor: '#f8f9fa'
    },
    progressContainer: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      margin: '20px 0',
      position: 'relative' as const
    },
    progressBar: {
      position: 'absolute' as const,
      top: '50%',
      left: '0',
      transform: 'translateY(-50%)',
      height: '2px',
      backgroundColor: '#e0e0e0',
      width: '100%',
      zIndex: 0
    },
    progressBarFill: {
      position: 'absolute' as const,
      top: '50%',
      left: '0',
      transform: 'translateY(-50%)',
      height: '2px',
      backgroundColor: '#4caf50',
      width: `${(currentStep / (steps.length - 1)) * 100}%`,
      zIndex: 1,
      transition: 'width 0.3s ease'
    },
    stepCircle: {
      width: '30px',
      height: '30px',
      borderRadius: '50%',
      backgroundColor: '#fff',
      border: '2px solid #e0e0e0',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      fontSize: '14px',
      fontWeight: 'bold' as const,
      zIndex: 2,
      position: 'relative' as const
    },
    stepCircleActive: {
      border: '2px solid #4caf50',
      backgroundColor: '#4caf50',
      color: '#fff'
    },
    stepCircleCompleted: {
      border: '2px solid #4caf50',
      backgroundColor: '#4caf50',
      color: '#fff'
    },
    stepLabel: {
      position: 'absolute' as const,
      top: '35px',
      left: '50%',
      transform: 'translateX(-50%)',
      fontSize: '12px',
      whiteSpace: 'nowrap' as const
    },
    content: {
      padding: '30px'
    },
    footer: {
      padding: '20px',
      borderTop: '1px solid #ddd',
      display: 'flex',
      justifyContent: 'space-between'
    },
    button: {
      padding: '8px 16px',
      borderRadius: '4px',
      cursor: 'pointer',
      border: 'none',
      fontWeight: 'bold' as const
    },
    backButton: {
      backgroundColor: '#f0f0f0',
      color: '#333'
    },
    nextButton: {
      backgroundColor: '#4caf50',
      color: '#fff'
    },
    disabledButton: {
      opacity: 0.5,
      cursor: 'not-allowed'
    },
    successMessage: {
      backgroundColor: '#e8f5e9',
      color: '#2e7d32',
      padding: '10px',
      borderRadius: '4px',
      marginTop: '10px',
      textAlign: 'center' as const
    },
    errorMessage: {
      backgroundColor: '#ffebee',
      color: '#c62828',
      padding: '10px',
      borderRadius: '4px',
      marginTop: '10px',
      textAlign: 'center' as const
    },
    publishOptions: {
      marginTop: '20px',
      backgroundColor: '#f8f9fa',
      padding: '20px',
      borderRadius: '8px',
      textAlign: 'center' as const
    },
    publishOptionButtons: {
      display: 'flex',
      justifyContent: 'center',
      gap: '20px',
      marginTop: '15px'
    },
    publishButton: {
      backgroundColor: '#4caf50',
      color: '#fff',
      padding: '10px 20px',
      borderRadius: '4px',
      border: 'none',
      fontWeight: 'bold' as const,
      cursor: 'pointer'
    },
    draftButton: {
      backgroundColor: '#ff9800',
      color: '#fff',
      padding: '10px 20px',
      borderRadius: '4px',
      border: 'none',
      fontWeight: 'bold' as const,
      cursor: 'pointer'
    }
  };

  // Generate step circles with connecting line
  const renderProgressSteps = () => {
    return (
      <div style={wizardStyles.progressContainer}>
        <div style={wizardStyles.progressBar}></div>
        <div style={wizardStyles.progressBarFill}></div>
        {steps.map((step, index) => (
          <div key={index} style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                ...wizardStyles.stepCircle,
                ...(index === currentStep ? wizardStyles.stepCircleActive : {}),
                ...(index < currentStep ? wizardStyles.stepCircleCompleted : {})
              }}
            >
              {index < currentStep ? '✓' : index + 1}
            </div>
            <div style={wizardStyles.stepLabel}>{step.title}</div>
          </div>
        ))}
      </div>
    );
  };

  // Calculate if the next button should be disabled based on current step
  const isNextDisabled = () => {
    switch (currentStep) {
      case 0: // Event Selection
        return !albumSettings.eventId;
      case 1: // Style Selection
        return !albumSettings.style;
      case 2: // Photo Selection
        return albumSettings.photos.length === 0;
      default:
        return false;
    }
  };

  return (
    <div style={wizardStyles.container}>
      <div style={wizardStyles.header}>
        <h2>{editMode ? 'Edit Album' : 'Create Photo Album'}</h2>
        {renderProgressSteps()}
      </div>
      
      <div style={wizardStyles.content}>
        {!showPublishOption ? (
          <CurrentStepComponent
            events={events}
            albumSettings={albumSettings}
            updateSettings={updateSettings}
          />
        ) : (
          <div style={wizardStyles.publishOptions}>
            <h3>Your album is ready to be saved!</h3>
            <p>You can save it as a draft to continue editing later, or publish it to finalize the album.</p>
            <p><strong>Note:</strong> Published albums cannot be edited unless you explicitly choose to edit them.</p>
            
            <div style={wizardStyles.publishOptionButtons}>
              <button 
                onClick={handleSaveAsDraft} 
                disabled={isSaving} 
                style={wizardStyles.draftButton}
              >
                {isSaving ? 'Saving...' : 'Save as Draft'}
              </button>
              <button 
                onClick={handlePublish} 
                disabled={isSaving} 
                style={wizardStyles.publishButton}
              >
                {isSaving ? 'Publishing...' : 'Publish Album'}
              </button>
            </div>
          </div>
        )}
        
        {saveSuccess && (
          <div style={wizardStyles.successMessage}>
            Album successfully {editMode ? 'updated' : 'saved'}! Redirecting to albums page...
          </div>
        )}
        
        {saveError && (
          <div style={wizardStyles.errorMessage}>
            {saveError}
          </div>
        )}
      </div>
      
      <div style={wizardStyles.footer}>
        <button
          onClick={handleBack}
          style={{
            ...wizardStyles.button,
            ...wizardStyles.backButton,
            ...(currentStep === 0 && !showPublishOption ? wizardStyles.disabledButton : {})
          }}
          disabled={currentStep === 0 && !showPublishOption}
        >
          Back
        </button>
        
        {!showPublishOption && (
          <button
            onClick={handleNext}
            style={{
              ...wizardStyles.button,
              ...wizardStyles.nextButton,
              ...(isNextDisabled() ? wizardStyles.disabledButton : {})
            }}
            disabled={isNextDisabled()}
          >
            {currentStep === steps.length - 1 ? 'Finalize Album' : 'Next'}
          </button>
        )}
      </div>
    </div>
  );
};

export default AlbumCreationWizard; 