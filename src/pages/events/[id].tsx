/**
 * Event Details Page
 * 
 * This page displays and allows editing of an event's details.
 * It features a tabbed interface for organizing different aspects of the event
 * (general info, appearance, etc.), edit and delete functionality, and
 * a live feed sharing section. The page uses custom hooks for data management
 * and leverages smaller, focused components for the UI.
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/hooks/useAuth';
import AppLayout from '@/components/layouts/AppLayout';
import Link from 'next/link';

// Custom hooks
import { useEventData } from '@/hooks/useEventData';
import { useEventForm } from '@/hooks/useEventForm';

// Components
import { styles } from '@/components/events/styles';
import TabsContainer from '@/components/events/TabsContainer';
import { GeneralTab, AppearanceTab, PlaceholderTab, VendorTab, ModerateTab, GalleryTab, MessagesTab } from '@/components/events/tabs';
import eventSettingsStyles from '@/styles/EventSettings.module.css';

// Types
import { TabType } from '@/components/events/types';

export const dynamic = 'force-dynamic';

export async function getServerSideProps() {
  // Disable static optimisation so that this dynamic route is always
  // rendered at request time (needed for Vercel deployment)
  return {
    props: {},
  };
}

const EventPage = () => {
  const router = useRouter();
  const { id } = router.query;
  const { user, loading } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('general');

  // Use custom hooks for data fetching and form handling
  const {
    event,
    setEvent,
    isLoading,
    error,
    setError,
    formData,
    setFormData,
    logoPreview,
    setLogoPreview,
    backgroundPreview,
    setBackgroundPreview,
    logoSize,
    setLogoSize
  } = useEventData(id, user);

  const {
    isSaving,
    isDeleting,
    fileInputRef,
    logoFile,
    handleInputChange,
    handleLogoChange,
    backgroundInputRef,
    handleBackgroundChange,
    videoInputRef,
    videoPreview,
    isUploadingVideo,
    handleVideoChange,
    handleVideoUpload,
    handleVideoDelete,
    clearVideoPreview,
    handleVideoToggle,
    clearSelectedFiles,
    handleSubmit,
    handleDelete
  } = useEventForm(
    id,
    event,
    user,
    setEvent,
    setError,
    formData,
    setFormData,
    setIsEditing,
    setLogoPreview,
    setBackgroundPreview,
    logoSize
  );

  const handleCancelClick = () => {
    if (event) {
      const defaultDesign = {
        theme: 'Default',
        primaryColor: '#4CAF50',
        secondaryColor: '#2196F3',
        font: 'Rubik, sans-serif',
        logoUrl: '',
        logoSize: 100,
        bgImgUrl: '',
        topText: 'ברוכים הבאים לבת מצווש',
        bottomText: 'של רומי'
      };
      setFormData({
        name: event.name,
        date: event.date,
        type: event.type,
        location: event.location,
        moderationEnabled: event.moderationEnabled || false,
        imageModerationEnabled: event.imageModerationEnabled || false,
        maxTextPostsPerGuest: event.maxTextPostsPerGuest ?? 5,
        maxPhotoPostsPerGuest: event.maxPhotoPostsPerGuest ?? 5,
        imageTransitionSpeed: event.imageTransitionSpeed ?? 2000,
        profanityFilterEnabled: event.profanityFilterEnabled !== undefined ? event.profanityFilterEnabled : true,
        galleryUploadDisabled: event.galleryUploadDisabled !== undefined ? event.galleryUploadDisabled : true,
        presentationVideoUrl: event.presentationVideoUrl,
        presentationVideoEnabled: event.presentationVideoEnabled || false,
        designSettings: event.designSettings || defaultDesign
      });
      
      // Reset preview states to saved values
      if (event.designSettings?.logoUrl) {
        setLogoPreview(event.designSettings.logoUrl);
      } else {
        setLogoPreview('');
      }
      
      if (event.designSettings?.bgImgUrl) {
        setBackgroundPreview(event.designSettings.bgImgUrl);
      } else {
        setBackgroundPreview('');
      }
      
      // Reset logo size to saved value
      if (event.designSettings?.logoSize) {
        setLogoSize(event.designSettings.logoSize);
      } else {
        setLogoSize(100);
      }
      
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (backgroundInputRef.current) backgroundInputRef.current.value = '';
    }
    setIsEditing(false);
    clearSelectedFiles();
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

  // Render tab content based on active tab
  const renderTabContent = () => {
    if (isEditing) {
      switch (activeTab) {
        case 'general':
          return (
            <GeneralTab
              event={event}
              isEditing={isEditing}
              formData={formData}
              handleInputChange={handleInputChange}
              onStartEditing={() => setIsEditing(true)}
              onCancel={handleCancelClick}
              isSaving={isSaving}
              onDelete={handleDelete}
              isDeleting={isDeleting}
            />
          );
        case 'appearance':
          return (
            <AppearanceTab
              event={event}
              isEditing={isEditing}
              formData={formData}
              logoPreview={logoPreview}
              backgroundPreview={backgroundPreview}
              // @ts-ignore - fileInputRef is properly typed in the hook
              fileInputRef={fileInputRef}
              handleInputChange={handleInputChange}
              handleLogoChange={handleLogoChange}
              // @ts-ignore - backgroundInputRef is properly typed in the hook
              backgroundInputRef={backgroundInputRef}
              handleBackgroundChange={handleBackgroundChange}
              onCancel={handleCancelClick}
              isSaving={isSaving}
              logoSize={logoSize}
              setLogoSize={setLogoSize}
              videoInputRef={videoInputRef}
              videoPreview={videoPreview}
              isUploadingVideo={isUploadingVideo}
              handleVideoChange={handleVideoChange}
              handleVideoUpload={handleVideoUpload}
              handleVideoDelete={handleVideoDelete}
              clearVideoPreview={clearVideoPreview}
              handleVideoToggle={handleVideoToggle}
            />
          );
        case 'moderation':
          return (
            <ModerateTab
              event={event}
              isEditing={isEditing}
              formData={formData}
              handleInputChange={handleInputChange}
            />
          );
        case 'collaborators':
          return <VendorTab eventId={id as string} />;
        case 'gallery':
          return <GalleryTab eventId={id as string} />;
        case 'messages':
          return <MessagesTab eventId={id as string} />;
        default:
          return null;
      }
    } else {
      switch (activeTab) {
        case 'general':
          return (
            <GeneralTab
              event={event}
              isEditing={isEditing}
              formData={formData}
              handleInputChange={handleInputChange}
              onStartEditing={() => setIsEditing(true)}
              onCancel={handleCancelClick}
              isSaving={isSaving}
              onDelete={handleDelete}
              isDeleting={isDeleting}
            />
          );
        case 'appearance':
          return (
            <AppearanceTab
              event={event}
              isEditing={isEditing}
              formData={formData}
              logoPreview={logoPreview}
              backgroundPreview={backgroundPreview}
              // @ts-ignore - fileInputRef is properly typed in the hook
              fileInputRef={fileInputRef}
              handleInputChange={handleInputChange}
              handleLogoChange={handleLogoChange}
              // @ts-ignore - backgroundInputRef is properly typed in the hook
              backgroundInputRef={backgroundInputRef}
              handleBackgroundChange={handleBackgroundChange}
              onCancel={handleCancelClick}
              isSaving={isSaving}
              logoSize={logoSize}
              setLogoSize={setLogoSize}
              videoInputRef={videoInputRef}
              videoPreview={videoPreview}
              isUploadingVideo={isUploadingVideo}
              handleVideoChange={handleVideoChange}
              handleVideoUpload={handleVideoUpload}
              handleVideoDelete={handleVideoDelete}
              clearVideoPreview={clearVideoPreview}
              handleVideoToggle={handleVideoToggle}
            />
          );
        case 'moderation':
          return (
            <ModerateTab
              event={event}
              isEditing={isEditing}
              formData={formData}
              handleInputChange={handleInputChange}
            />
          );
        case 'collaborators':
          return <VendorTab eventId={id as string} />;
        case 'gallery':
          return <GalleryTab eventId={id as string} />;
        case 'messages':
          return <MessagesTab eventId={id as string} />;
        default:
          return null;
      }
    }
  };

  return (
    <AppLayout>
      <div className={eventSettingsStyles.eventSettingsPageContainer} style={styles.container}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
          <Link href="/events">
            <button style={styles.backButton}>
              חזרה לאירועים
            </button>
          </Link>
        </div>

        {error && (
          <div style={styles.errorMessage}>
            {error}
          </div>
        )}
        
        {isLoading ? (
          <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }} />
        ) : !event ? (
          <div>Event not found</div>
        ) : (
          <>
            <div className={eventSettingsStyles.eventHeader} style={styles.eventHeader}>
              <div style={styles.eventHeaderContent}>
                <img 
                  src="/assets/illustrations/event/event_header_lady.svg" 
                  alt="Event illustration"
                  style={styles.eventHeaderIllustration}
                />
                <div style={styles.eventHeaderText}>
                  <h1 style={styles.eventHeaderTitle}>{event.name}</h1>
                  <p style={styles.eventHeaderDescription}>
                  אנחנו מאחלים לכם מכל צוות Oosht אירוע בלתי נשכח ושמחים לתרום לשיפור האירוע, אנחנו מתרגשים בדיוק כמוכם, נתראה על המסך!                  </p>
                </div>
              </div>
            </div>

            <div className={eventSettingsStyles.eventCard} style={styles.card}>
            <TabsContainer activeTab={activeTab} setActiveTab={setActiveTab} />
            
            {activeTab === 'general' || activeTab === 'appearance' ? (
              <form onSubmit={handleSubmit}>
                {renderTabContent()}
              </form>
            ) : isEditing ? (
              <form onSubmit={handleSubmit}>
                {renderTabContent()}
              </form>
            ) : (
              <>
                {renderTabContent()}
                
                <div style={{ ...styles.sectionDivider, display: 'flex' }} />
              </>
            )}
          </div>
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default EventPage;
