/**
 * General Event Details Tab
 * 
 * This component renders the general information tab for event details,
 * handling both view and edit modes. It displays/edits basic event information
 * like name, date, type, and location. The component is purely presentational
 * and receives all data and handlers as props.
 */

import React from 'react';
import { EventData, EventFormData } from '../../types';
import { EventFormFields } from './components/EventFormFields';
import { QRCodeSection } from './components/QRCodeSection';
import { ActionButtons } from './components/ActionButtons';
import { DeleteConfirmationModal } from './components/DeleteConfirmationModal';
import { containerWithButtonsStyle, panelStyle, buttonGroupStyle } from './styles';

interface GeneralTabProps {
  event: EventData | null;
  isEditing: boolean;
  formData: EventFormData;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onStartEditing?: () => void;
  onCancel?: () => void;
  isSaving?: boolean;
  onDelete?: () => void;
  isDeleting?: boolean;
}

const GeneralTab: React.FC<GeneralTabProps> = ({
  event,
  isEditing,
  formData,
  handleInputChange,
  onStartEditing,
  onCancel,
  isSaving,
  onDelete,
  isDeleting
}) => {
  const [liveFeedUrl, setLiveFeedUrl] = React.useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = React.useState('');

  // Generate live feed URL dynamically based on current domain
  React.useEffect(() => {
    if (event?.id && typeof window !== 'undefined') {
      const currentOrigin = window.location.origin;
      setLiveFeedUrl(`${currentOrigin}/live/${event.id}`);
    }
  }, [event?.id]);

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
    setDeleteConfirmName('');
  };

  const handleDeleteCancel = () => {
    setShowDeleteConfirm(false);
    setDeleteConfirmName('');
  };

  const handleDeleteConfirm = () => {
    if (!onDelete || !event) return;

    if (deleteConfirmName.trim() === event.name.trim()) {
      setShowDeleteConfirm(false);
      setDeleteConfirmName('');
      onDelete();
    }
  };

  return (
    <div style={containerWithButtonsStyle}>
      <div style={panelStyle} data-panel="general-settings">
        <EventFormFields
          formData={formData}
          handleInputChange={handleInputChange}
        />
      </div>
      <div style={buttonGroupStyle}>
        {liveFeedUrl && (
          <QRCodeSection
            event={event}
            liveFeedUrl={liveFeedUrl}
          />
        )}
        <ActionButtons
          isSaving={isSaving}
          isDeleting={isDeleting}
          onCancel={onCancel}
          onDelete={onDelete ? handleDeleteClick : undefined}
        />
      </div>
      <DeleteConfirmationModal
        event={event}
        show={showDeleteConfirm}
        deleteConfirmName={deleteConfirmName}
        onNameChange={setDeleteConfirmName}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
      />
    </div>
  );
};

export default GeneralTab;
