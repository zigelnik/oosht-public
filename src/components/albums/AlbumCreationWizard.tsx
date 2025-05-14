import { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { useAuth } from '@/hooks/useAuth';
import EventSelection from './steps/EventSelection';
import StyleSelection from './steps/StyleSelection';
import PhotoSelection from './steps/PhotoSelection';
import AlbumPreview from './steps/AlbumPreview';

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
}

const AlbumCreationWizard: React.FC<AlbumCreationWizardProps> = ({ events }) => {
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [albumSettings, setAlbumSettings] = useState<AlbumSettings>({
    eventId: '',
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

  // Steps of the album creation process
  const steps = [
    { title: 'Select Event', component: EventSelection },
    { title: 'Choose Style', component: StyleSelection },
    { title: 'Select Photos', component: PhotoSelection },
    { title: 'Preview Album', component: AlbumPreview }
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // If we're on the last step and the user clicks Next/Finish, save the album
      saveAlbum();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const updateSettings = (newSettings: Partial<AlbumSettings>) => {
    setAlbumSettings({ ...albumSettings, ...newSettings });
  };

  // Save album to Firestore
  const saveAlbum = async () => {
    if (!user) return;
    
    setIsSaving(true);
    setSaveError(null);
    
    try {
      // Create a saveable version of the album with photo references only
      // This avoids storing large base64 strings in Firestore
      const saveableAlbum = {
        eventId: albumSettings.eventId,
        style: albumSettings.style,
        backgroundColor: albumSettings.backgroundColor,
        fontFamily: albumSettings.fontFamily,
        coverTitle: albumSettings.coverTitle,
        layout: albumSettings.layout,
        coverTexture: albumSettings.coverTexture,
        coverBorder: albumSettings.coverBorder,
        coverShadow: albumSettings.coverShadow,
        // Only store IDs for posts that come from the database
        photoRefs: albumSettings.photos
          .filter(photo => !photo.id.startsWith('uploaded_'))
          .map(photo => photo.id),
        // Track how many uploaded photos (not from the database) are in the album
        uploadedPhotoCount: albumSettings.photos.filter(photo => photo.id.startsWith('uploaded_')).length,
        userId: user.uid,
        createdAt: serverTimestamp(),
        eventName: events.find(e => e.id === albumSettings.eventId)?.name || ''
      };
      
      // Add to 'albums' collection
      await addDoc(collection(db, 'albums'), saveableAlbum);
      
      setSaveSuccess(true);
    } catch (error) {
      console.error('Error saving album:', error);
      setSaveError('Failed to save album. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const CurrentStepComponent = steps[currentStep].component;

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
        <h2>Create Photo Album</h2>
        {renderProgressSteps()}
      </div>
      
      <div style={wizardStyles.content}>
        <CurrentStepComponent
          events={events}
          albumSettings={albumSettings}
          updateSettings={updateSettings}
        />
        
        {saveSuccess && (
          <div style={wizardStyles.successMessage}>
            Album successfully saved! You can continue editing or go back to events.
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
            ...(currentStep === 0 ? wizardStyles.disabledButton : {})
          }}
          disabled={currentStep === 0}
        >
          Back
        </button>
        
        <button
          onClick={handleNext}
          style={{
            ...wizardStyles.button,
            ...wizardStyles.nextButton,
            ...(isNextDisabled() || isSaving ? wizardStyles.disabledButton : {})
          }}
          disabled={isNextDisabled() || isSaving}
        >
          {currentStep === steps.length - 1 
            ? (isSaving ? 'Saving...' : 'Save Album') 
            : 'Next'}
        </button>
      </div>
    </div>
  );
};

export default AlbumCreationWizard; 