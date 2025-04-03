import React, { useState } from 'react';
import EventModal from './EventModal';

interface CreateEventButtonProps {
  onEventCreated?: () => void;
}

const CreateEventButton: React.FC<CreateEventButtonProps> = ({ onEventCreated }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  const buttonStyle: React.CSSProperties = {
    backgroundColor: '#4CAF50',
    color: 'white',
    padding: '10px 20px',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  };

  return (
    <>
      <button 
        onClick={openModal} 
        style={buttonStyle}
      >
        Create New Event
      </button>
      {isModalOpen && <EventModal isOpen={isModalOpen} onClose={closeModal} onEventCreated={onEventCreated} />}
    </>
  );
};

export default CreateEventButton; 