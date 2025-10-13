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
import LiveFeedSection from '@/components/events/LiveFeedSection';
import { GeneralTab, AppearanceTab, PlaceholderTab, ModerateTab, GalleryTab } from '@/components/events/tabs';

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
    setLogoPreview
  } = useEventData(id, user);

  const {
    isSaving,
    isDeleting,
    fileInputRef,
    logoFile,
    handleInputChange,
    handleLogoChange,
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
    setIsEditing
  );

  const handleCancelClick = () => {
    if (event) {
      const defaultDesign = {
        theme: 'Default',
        primaryColor: '#4CAF50',
        secondaryColor: '#2196F3',
        font: 'Arial, sans-serif',
        logoUrl: ''
      };
      setFormData({
        name: event.name,
        date: event.date,
        type: event.type,
        location: event.location,
        moderationEnabled: event.moderationEnabled || false,
        designSettings: event.designSettings || defaultDesign
      });
    }
    setIsEditing(false);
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
            />
          );
        case 'appearance':
          return (
            <AppearanceTab
              event={event}
              isEditing={isEditing}
              formData={formData}
              logoPreview={logoPreview}
              // @ts-ignore - fileInputRef is properly typed in the hook
              fileInputRef={fileInputRef}
              handleInputChange={handleInputChange}
              handleLogoChange={handleLogoChange}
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
          return <PlaceholderTab title="Collaborator management" />;
        case 'gallery':
          return <GalleryTab eventId={id as string} />;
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
            />
          );
        case 'appearance':
          return (
            <AppearanceTab
              event={event}
              isEditing={isEditing}
              formData={formData}
              logoPreview={logoPreview}
              // @ts-ignore - fileInputRef is properly typed in the hook
              fileInputRef={fileInputRef}
              handleInputChange={handleInputChange}
              handleLogoChange={handleLogoChange}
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
          return <PlaceholderTab title="Collaborator management" />;
        case 'gallery':
          return <GalleryTab eventId={id as string} />;
        default:
          return null;
      }
    }
  };

  return (
    <AppLayout>
      <div style={styles.container}>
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
            <div style={styles.eventHeader}>
              <div style={styles.eventHeaderContent}>
                <img 
                  src="/assets/event_header_lady.svg" 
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

            <div style={styles.card}>
            <TabsContainer activeTab={activeTab} setActiveTab={setActiveTab} />
            
            {isEditing ? (
              <form onSubmit={handleSubmit}>
                {renderTabContent()}

                {(
                  <div style={styles.sectionDivider}>
                    <button 
                      type="submit" 
                      style={{ 
                        ...styles.button, 
                        opacity: isSaving ? 0.7 : 1
                      }}
                      disabled={isSaving}
                    >
                      {isSaving ? 'שומר...' : 'שמור שינויים'}
                    </button>
                    <button 
                      type="button" 
                      onClick={handleCancelClick}
                      style={styles.deleteButton}
                      disabled={isSaving}
                    >
                      ביטול
                    </button>
                  </div>
                )}
              </form>
            ) : (
              <>
                {renderTabContent()}
                
                <div style={{ ...styles.sectionDivider, display: 'flex' }}>
                  <button 
                    onClick={() => setIsEditing(true)}
                    style={styles.editButton}
                  >
                    ערוך {
                      activeTab === 'general' ? 'הגדרות כלליות' : 
                      activeTab === 'appearance' ? 'נראות' : 
                      activeTab === 'moderation' ? 'אבטחה' :
                      activeTab === 'gallery' ? 'גלריה' :
                      activeTab === 'collaborators' ? 'כניסת ספקים' : activeTab
                    }
                  </button>
                  {activeTab === 'general' && (
                    <button 
                      onClick={handleDelete}
                      style={{ 
                        ...styles.deleteButton, 
                        opacity: isDeleting ? 0.7 : 1
                      }}
                      disabled={isDeleting}
                    >
                      {isDeleting ? 'מוחק...' : 'מחק אירוע'}
                    </button>
                  )}
                </div>

                <form onSubmit={handleSubmit}>
                  <div style={styles.sectionDivider}>
                    <button 
                      type="submit" 
                      style={{ 
                        ...styles.button, 
                        opacity: isSaving ? 0.7 : 1
                      }}
                      disabled={isSaving}
                    >
                      {isSaving ? 'שומר...' : 'שמור שינויים'}
                    </button>
                    <button 
                      type="button" 
                      onClick={handleCancelClick}
                      style={styles.deleteButton}
                      disabled={isSaving}
                    >
                      ביטול
                    </button>
                  </div>
                </form>
              </>
            )}
            
            {event && <LiveFeedSection event={event} />}
          </div>
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default EventPage;
