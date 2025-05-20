import React from 'react';
import { AlbumSettings } from '../AlbumCreationWizard';

interface EventSelectionProps {
  events: any[];
  albumSettings: AlbumSettings;
  updateSettings: (settings: Partial<AlbumSettings>) => void;
  goToStep?: (stepIndex: number) => void;
}

const EventSelection: React.FC<EventSelectionProps> = ({ events, albumSettings, updateSettings }) => {
  // Handle event selection
  const handleEventSelection = (eventId: string, eventName: string) => {
    updateSettings({ 
      eventId,
      coverTitle: eventName // Default cover title to event name
    });
  };

  // Styles
  const styles = {
    container: {
      marginBottom: '30px'
    },
    header: {
      marginBottom: '20px'
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
      gap: '20px',
      marginTop: '20px'
    },
    card: {
      border: '1px solid #e0e0e0',
      borderRadius: '8px',
      padding: '15px',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      backgroundColor: '#fff'
    },
    selectedCard: {
      borderColor: '#4caf50',
      boxShadow: '0 0 0 2px rgba(76, 175, 80, 0.5)'
    },
    cardTitle: {
      margin: '0 0 10px 0',
      fontSize: '18px',
      fontWeight: 'bold' as const
    },
    cardDetail: {
      margin: '5px 0',
      fontSize: '14px',
      color: '#666'
    },
    emptyState: {
      textAlign: 'center' as const,
      padding: '40px',
      backgroundColor: '#f9f9f9',
      borderRadius: '8px',
      color: '#666'
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3>Select an Event for Your Album</h3>
        <p>Choose the event from which you would like to create a photo album.</p>
      </div>

      {events.length === 0 ? (
        <div style={styles.emptyState}>
          <p>You don't have any events yet. Create an event first to make an album.</p>
        </div>
      ) : (
        <div style={styles.grid}>
          {events.map((event) => (
            <div
              key={event.id}
              style={{
                ...styles.card,
                ...(albumSettings.eventId === event.id ? styles.selectedCard : {})
              }}
              onClick={() => handleEventSelection(event.id, event.name)}
            >
              <h3 style={styles.cardTitle}>{event.name}</h3>
              <p style={styles.cardDetail}>
                <strong>Date:</strong> {new Date(event.date).toLocaleDateString()}
              </p>
              <p style={styles.cardDetail}>
                <strong>Type:</strong> {event.type}
              </p>
              <p style={styles.cardDetail}>
                <strong>Location:</strong> {event.location}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default EventSelection; 