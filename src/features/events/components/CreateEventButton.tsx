import React, { useState } from 'react';
import EventModal from './EventModal';
import Image from 'next/image';
import styles from '@/styles/Events.module.css';

interface CreateEventButtonProps {
  onEventCreated?: () => void;
}

const CreateEventButton: React.FC<CreateEventButtonProps> = ({ onEventCreated }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  return (
    <>
      <div 
        onClick={openModal} 
        className={styles.createEventCard}
      >
        <div className={styles.createEventContent}>
          <Image 
            src="/assets/icons/add_event.svg" 
            alt="Add Event"
            width={80}
            height={80}
          />
          <div className={styles.createEventText}>
            צור אירוע חדש
          </div>
        </div>
      </div>
      {isModalOpen && <EventModal isOpen={isModalOpen} onClose={closeModal} onEventCreated={onEventCreated} />}
    </>
  );
};

export default CreateEventButton;

