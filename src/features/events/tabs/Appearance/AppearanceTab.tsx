/**
 * Event Appearance Tab
 * 
 * This component handles the appearance customization tab for events,
 * allowing users to modify design settings like theme, colors, fonts,
 * and logo. It supports both view and edit modes, and handles file
 * uploads for event logos. All state management is handled by parent
 * components via props.
 */

import React from 'react';
import { EventData, EventFormData } from '../../types';
import { ThemeSelector } from './components/ThemeSelector';
import { BackgroundImageUpload } from './components/BackgroundImageUpload';
import { MobileMockupPreview } from './components/MobileMockupPreview';
import { PresentationVideoSection } from './components/PresentationVideoSection';
import { ActionButtons } from './components/ActionButtons';
import { containerWithButtonsStyle, panelStyle, buttonGroupStyle, separatorStyle } from './styles';

interface AppearanceTabProps {
  event: EventData | null;
  isEditing: boolean;
  formData: EventFormData;
  logoPreview: string;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  handleLogoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  backgroundPreview?: string;
  backgroundInputRef?: React.RefObject<HTMLInputElement>;
  handleBackgroundChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCancel?: () => void;
  isSaving?: boolean;
  logoSize?: number;
  setLogoSize?: (size: number) => void;
  videoInputRef?: React.RefObject<HTMLInputElement>;
  videoPreview?: string | null;
  isUploadingVideo?: boolean;
  handleVideoChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleVideoUpload?: () => void;
  handleVideoDelete?: () => void;
  clearVideoPreview?: () => void;
  handleVideoToggle?: (enabled: boolean) => void;
}

const AppearanceTab: React.FC<AppearanceTabProps> = ({
  event,
  isEditing,
  formData,
  logoPreview,
  fileInputRef,
  handleInputChange,
  handleLogoChange,
  backgroundPreview,
  backgroundInputRef,
  handleBackgroundChange,
  onCancel,
  isSaving,
  logoSize: propLogoSize,
  setLogoSize: propSetLogoSize,
  videoInputRef,
  videoPreview,
  isUploadingVideo,
  handleVideoChange,
  handleVideoUpload,
  handleVideoDelete,
  clearVideoPreview,
  handleVideoToggle
}) => {
  const [backgroundFileName, setBackgroundFileName] = React.useState('');
  const [logoFileName, setLogoFileName] = React.useState('');
  const [internalLogoSize, setInternalLogoSize] = React.useState(100);
  
  // Use prop values if provided, otherwise use internal state
  const logoSize = propLogoSize !== undefined ? propLogoSize : internalLogoSize;
  const setLogoSize = propSetLogoSize || setInternalLogoSize;

  // Track file selection changes
  React.useEffect(() => {
    const bgInput = backgroundInputRef?.current;
    if (bgInput && bgInput.files && bgInput.files.length > 0) {
      setBackgroundFileName(bgInput.files[0].name);
    } else if (!backgroundPreview && !formData.designSettings.bgImgUrl) {
      setBackgroundFileName('');
    }
  }, [backgroundPreview, formData.designSettings.bgImgUrl, backgroundInputRef]);

  React.useEffect(() => {
    const logoInput = fileInputRef?.current;
    if (logoInput && logoInput.files && logoInput.files.length > 0) {
      setLogoFileName(logoInput.files[0].name);
    } else if (!logoPreview && !formData.designSettings.logoUrl) {
      setLogoFileName('');
    }
  }, [logoPreview, formData.designSettings.logoUrl, fileInputRef]);

  // Initialize logo size from saved data
  React.useEffect(() => {
    if (formData.designSettings.logoSize && !propLogoSize) {
      setInternalLogoSize(formData.designSettings.logoSize);
    }
  }, [formData.designSettings.logoSize, propLogoSize]);

  return (
    <div style={containerWithButtonsStyle}>
      <div style={panelStyle} data-panel="appearance-settings">
        <ThemeSelector
          theme={formData.designSettings.theme}
          onChange={handleInputChange}
        />
        <BackgroundImageUpload
          backgroundInputRef={backgroundInputRef}
          backgroundFileName={backgroundFileName}
          onFileChange={handleBackgroundChange || (() => {})}
          onFileNameChange={setBackgroundFileName}
        />
      </div>
      <div style={buttonGroupStyle}>
        <MobileMockupPreview
          event={event}
          formData={formData}
          backgroundPreview={backgroundPreview}
          logoPreview={logoPreview}
          logoSize={logoSize}
        />
        <div style={separatorStyle} />
        <ActionButtons
          isSaving={isSaving}
          onCancel={onCancel}
        />
        <div style={separatorStyle} />
        <PresentationVideoSection
          formData={formData}
          videoInputRef={videoInputRef}
          videoPreview={videoPreview}
          isUploadingVideo={isUploadingVideo}
          handleVideoChange={handleVideoChange}
          handleVideoUpload={handleVideoUpload}
          handleVideoDelete={handleVideoDelete}
          clearVideoPreview={clearVideoPreview}
          handleVideoToggle={handleVideoToggle}
        />
      </div>
    </div>
  );
};

export default AppearanceTab;
