/**
 * Presentation Video Section Component
 */

import React, { useState } from 'react';
import { EventFormData } from '../../../types';
import { videoSectionStyle, fieldWrapperStyle, labelStyle, fieldContainerStyle, inputFieldStyle } from '../styles';

interface PresentationVideoSectionProps {
  formData: EventFormData;
  videoInputRef?: React.RefObject<HTMLInputElement>;
  videoPreview?: string | null;
  isUploadingVideo?: boolean;
  handleVideoChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleVideoUpload?: () => void;
  handleVideoDelete?: () => void;
  clearVideoPreview?: () => void;
  handleVideoToggle?: (enabled: boolean) => void;
}

export const PresentationVideoSection: React.FC<PresentationVideoSectionProps> = ({
  formData,
  videoInputRef,
  videoPreview,
  isUploadingVideo,
  handleVideoChange,
  handleVideoUpload,
  handleVideoDelete,
  clearVideoPreview,
  handleVideoToggle
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  return (
    <div style={videoSectionStyle}>
      <label style={labelStyle}>סרטון מצגת</label>
      
      {/* Hidden file input */}
      <input
        type="file"
        id="presentationVideo"
        name="presentationVideo"
        ref={videoInputRef}
        onChange={handleVideoChange}
        accept="video/mp4"
        style={{ display: 'none' }}
      />
      
      {/* Video Upload */}
      {!formData.presentationVideoUrl && !videoPreview && (
        <div style={fieldWrapperStyle}>
          <div style={fieldContainerStyle}>
            <button
              type="button"
              onClick={() => videoInputRef?.current?.click()}
              disabled={isUploadingVideo}
              style={{
                ...inputFieldStyle,
                cursor: isUploadingVideo ? 'not-allowed' : 'pointer',
                backgroundColor: isUploadingVideo ? '#f5f5f5' : 'transparent',
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px dashed #d9d9d9'
              }}
            >
              {isUploadingVideo ? 'מעלה...' : 'בחר קובץ MP4'}
            </button>
          </div>
          <div style={{ color: '#666', fontSize: '12px', marginTop: '6px', textAlign: 'right' }}>
            מקסימום 200MB, רק קבצי MP4
          </div>
        </div>
      )}

      {/* Video Preview with Upload Button */}
      {videoPreview && (
        <div style={fieldWrapperStyle}>
          {formData.presentationVideoUrl && (
            <div style={{
              backgroundColor: '#fff3cd',
              border: '1px solid #ffc107',
              borderRadius: '6px',
              padding: '12px',
              marginBottom: '12px',
              textAlign: 'right',
              direction: 'rtl'
            }}>
              <strong style={{ color: '#856404' }}>⚠️ החלפת סרטון:</strong>
              <p style={{
                color: '#856404',
                fontSize: '14px',
                margin: '4px 0 0 0',
                lineHeight: '1.4'
              }}>
                העלאת הסרטון החדש תחליף את הסרטון הקיים
              </p>
            </div>
          )}
          <div style={{
            position: 'relative',
            width: '100%',
            maxWidth: '400px',
            marginBottom: '12px'
          }}>
            <video
              src={videoPreview}
              controls
              style={{
                width: '100%',
                borderRadius: '8px',
                maxHeight: '300px'
              }}
            />
          </div>
          <div style={{
            display: 'flex',
            gap: '10px',
            justifyContent: 'flex-end',
            flexWrap: 'wrap'
          }}>
            <button
              type="button"
              onClick={() => {
                clearVideoPreview?.();
                if (videoInputRef?.current) {
                  videoInputRef.current.value = '';
                }
              }}
              style={{
                padding: '10px 20px',
                backgroundColor: '#f5f5f5',
                color: '#333',
                border: '1px solid #d9d9d9',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600'
              }}
              disabled={isUploadingVideo}
            >
              ביטול
            </button>
            <button
              type="button"
              onClick={handleVideoUpload}
              disabled={isUploadingVideo}
              style={{
                padding: '10px 20px',
                backgroundColor: isUploadingVideo ? '#ccc' : '#4CAF50',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: isUploadingVideo ? 'not-allowed' : 'pointer',
                fontSize: '14px',
                fontWeight: '600',
                minWidth: '120px'
              }}
            >
              {isUploadingVideo ? 'מעלה...' : (formData.presentationVideoUrl ? '✓ החלף סרטון' : '✓ העלה סרטון')}
            </button>
          </div>
          {isUploadingVideo && (
            <div style={{
              fontSize: '12px',
              color: '#4CAF50',
              marginTop: '8px',
              textAlign: 'right',
              fontWeight: '600'
            }}>
              מעלה את הסרטון ל-R2...
            </div>
          )}
        </div>
      )}

      {/* Video Preview - Already Uploaded */}
      {formData.presentationVideoUrl && !videoPreview && (
        <div style={fieldWrapperStyle}>
          <div style={{
            position: 'relative',
            width: '100%',
            maxWidth: '400px',
            marginBottom: '12px'
          }}>
            <video
              src={formData.presentationVideoUrl}
              controls
              style={{
                width: '100%',
                borderRadius: '8px',
                maxHeight: '300px'
              }}
            />
          </div>
          
          {/* Delete Confirmation Dialog */}
          {showDeleteConfirm && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000
            }}>
              <div style={{
                backgroundColor: 'white',
                padding: '30px',
                borderRadius: '12px',
                maxWidth: '400px',
                direction: 'rtl',
                textAlign: 'center',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)'
              }}>
                <h3 style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  color: '#333',
                  marginBottom: '15px'
                }}>
                  מחיקת סרטון מצגת
                </h3>
                <p style={{
                  fontSize: '16px',
                  color: '#666',
                  marginBottom: '25px',
                  lineHeight: '1.5'
                }}>
                  האם אתה בטוח שברצונך למחוק את הסרטון?<br />
                  פעולה זו אינה ניתנת לביטול.
                </p>
                <div style={{
                  display: 'flex',
                  gap: '12px',
                  justifyContent: 'center'
                }}>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    style={{
                      padding: '10px 24px',
                      backgroundColor: '#f5f5f5',
                      color: '#333',
                      border: '1px solid #d9d9d9',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '15px',
                      fontWeight: '600',
                      fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                    }}
                  >
                    ביטול
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      handleVideoDelete?.();
                    }}
                    style={{
                      padding: '10px 24px',
                      backgroundColor: '#f44336',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '15px',
                      fontWeight: '600',
                      fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                    }}
                  >
                    מחק
                  </button>
                </div>
              </div>
            </div>
          )}
          
          <div style={{
            display: 'flex',
            gap: '10px',
            justifyContent: 'flex-end'
          }}>
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              style={{
                padding: '8px 16px',
                backgroundColor: '#f44336',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600'
              }}
            >
              מחק
            </button>
            <button
              type="button"
              onClick={() => videoInputRef?.current?.click()}
              style={{
                padding: '8px 16px',
                backgroundColor: '#666',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600'
              }}
            >
              החלף
            </button>
          </div>
        </div>
      )}

      {/* Toggle Switch */}
      {(formData.presentationVideoUrl || videoPreview) && (
        <div style={fieldWrapperStyle}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            backgroundColor: formData.presentationVideoEnabled ? '#e8f5e9' : '#f5f5f5',
            border: formData.presentationVideoEnabled ? '2px solid #4CAF50' : '1px solid #d9d9d9',
            borderRadius: '10px',
            transition: 'all 0.3s ease'
          }}>
            <label style={{
              ...labelStyle,
              marginBottom: 0,
              cursor: 'pointer',
              flex: 1,
              color: formData.presentationVideoEnabled ? '#2e7d32' : '#333333',
              fontWeight: formData.presentationVideoEnabled ? '700' : '600'
            }}>
              {formData.presentationVideoEnabled ? '✓ מצגת פעילה' : 'הפעל מצגת וידאו'}
            </label>
            <div
              style={{
                position: 'relative',
                width: '50px',
                height: '28px',
                backgroundColor: formData.presentationVideoEnabled ? '#4CAF50' : '#ccc',
                borderRadius: '14px',
                cursor: 'pointer',
                transition: 'background-color 0.3s ease',
                flexShrink: 0
              }}
              onClick={() => handleVideoToggle?.(!formData.presentationVideoEnabled)}
            >
              <div style={{
                position: 'absolute',
                top: '2px',
                left: formData.presentationVideoEnabled ? '24px' : '2px',
                width: '24px',
                height: '24px',
                backgroundColor: 'white',
                borderRadius: '50%',
                transition: 'left 0.3s ease',
                boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
              }} />
            </div>
          </div>
          <div style={{
            fontSize: '12px',
            color: '#666',
            marginTop: '8px',
            textAlign: 'right',
            direction: 'rtl'
          }}>
            {formData.presentationVideoEnabled
              ? 'הסרטון יוצג במסך האירוע במקום הקרוסלה וההודעות'
              : 'כאשר מופעל, הסרטון יוצג במסך האירוע במקום הקרוסלה וההודעות'}
          </div>
        </div>
      )}
    </div>
  );
};

