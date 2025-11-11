/**
 * Messages Tab Component
 * 
 * This component displays all text messages (posts with type 'text') for an event.
 * It allows event managers to view, hide, and delete messages.
 * Similar to GalleryTab but focused on text messages instead of images.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, where, orderBy, onSnapshot, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { Post } from '@/components/liveFeed/types';

interface MessagesTabProps {
  eventId: string;
}

interface GuestInfo {
  guestId: string;
  guestName: string;
  messageCount: number;
}

const MessagesTab: React.FC<MessagesTabProps> = ({ eventId }) => {
  const [textPosts, setTextPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [messageToDelete, setMessageToDelete] = useState<Post | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [messageToHide, setMessageToHide] = useState<Post | null>(null);
  const [isTogglingHide, setIsTogglingHide] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGuestId, setSelectedGuestId] = useState<string | null>(null);
  const [guestToDeleteAll, setGuestToDeleteAll] = useState<GuestInfo | null>(null);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  
  const MESSAGES_PER_PAGE = 20;

  // Fetch text posts from Firestore
  useEffect(() => {
    if (!eventId) return;

    try {
      const postsRef = collection(db, 'posts');
      const postsQuery = query(
        postsRef,
        where('eventId', '==', eventId),
        where('type', '==', 'text'),
        where('status', 'in', ['approved', 'hidden']), // Show both approved and hidden messages
        orderBy('createdAt', 'desc')
      );

      const unsubscribe = onSnapshot(postsQuery, (snapshot) => {
        const fetchedPosts: Post[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          fetchedPosts.push({
            id: doc.id,
            ...data
          } as Post);
        });

        setTextPosts(fetchedPosts);
        setIsLoading(false);
      }, (error) => {
        setError('Failed to load messages');
        setIsLoading(false);
      });

      return () => unsubscribe();
    } catch (error) {
      setError('Failed to load messages');
      setIsLoading(false);
    }
  }, [eventId]);

  // Format timestamp for display
  const formatPostTime = (timestamp: any) => {
    if (!timestamp) return '';
    
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Filter messages by selected guest
  const filteredMessages = useMemo(() => {
    if (!selectedGuestId) return textPosts;
    return textPosts.filter(post => post.guestId === selectedGuestId);
  }, [textPosts, selectedGuestId]);

  // Pagination logic
  const totalPages = Math.ceil(filteredMessages.length / MESSAGES_PER_PAGE);
  const startIndex = (currentPage - 1) * MESSAGES_PER_PAGE;
  const endIndex = startIndex + MESSAGES_PER_PAGE;
  const currentMessages = filteredMessages.slice(startIndex, endIndex);

  // Reset to first page when messages or selected guest change
  useEffect(() => {
    setCurrentPage(1);
  }, [filteredMessages.length, selectedGuestId]);

  // Pagination handlers
  const goToPage = (page: number) => {
    setCurrentPage(page);
  };

  const goToPreviousPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const goToNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  // Delete message functionality
  const handleDeleteMessage = async (message: Post) => {
    setIsDeleting(true);
    try {
      // Delete from Firestore
      await deleteDoc(doc(db, 'posts', message.id));
      
      // Remove from local state
      setTextPosts(prev => {
        const updatedPosts = prev.filter(p => p.id !== message.id);
        
        // Adjust current page if needed
        const newTotalPages = Math.ceil(updatedPosts.length / MESSAGES_PER_PAGE);
        if (currentPage > newTotalPages && newTotalPages > 0) {
          setCurrentPage(newTotalPages);
        }
        
        return updatedPosts;
      });
      
      // Close modal
      setMessageToDelete(null);
      
    } catch (error) {
      setError('Failed to delete message');
    } finally {
      setIsDeleting(false);
    }
  };

  const confirmDelete = () => {
    if (messageToDelete) {
      handleDeleteMessage(messageToDelete);
    }
  };

  const cancelDelete = () => {
    setMessageToDelete(null);
  };

  // Toggle hide/unhide message functionality
  const handleToggleHideMessage = async (message: Post) => {
    setIsTogglingHide(true);
    try {
      const newStatus = message.status === 'hidden' ? 'approved' : 'hidden';
      await updateDoc(doc(db, 'posts', message.id), {
        status: newStatus
      });
      
      // Update local state
      setTextPosts(prev => prev.map(p => 
        p.id === message.id ? { ...p, status: newStatus } : p
      ));
      
      // Close modal
      setMessageToHide(null);
    } catch (error) {
      setError('Failed to update message status');
    } finally {
      setIsTogglingHide(false);
    }
  };

  const confirmToggleHide = () => {
    if (messageToHide) {
      handleToggleHideMessage(messageToHide);
    }
  };

  const cancelToggleHide = () => {
    setMessageToHide(null);
  };

  // Get unique guests from messages (excluding vendors)
  const uniqueGuests = useMemo(() => {
    const guestMap = new Map<string, GuestInfo>();
    
    textPosts.forEach(post => {
      if (post.uploaderType === 'VENDOR_UPLOADER') return; // Skip vendors
      
      const guestId = post.guestId;
      if (!guestMap.has(guestId)) {
        guestMap.set(guestId, {
          guestId,
          guestName: post.guestName,
          messageCount: 0
        });
      }
      const guest = guestMap.get(guestId)!;
      guest.messageCount++;
    });
    
    return Array.from(guestMap.values()).sort((a, b) => 
      b.messageCount - a.messageCount
    );
  }, [textPosts]);

  // Filter guests by search query
  const filteredGuests = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const queryLower = searchQuery.toLowerCase();
    return uniqueGuests.filter(guest => 
      guest.guestName.toLowerCase().includes(queryLower)
    );
  }, [uniqueGuests, searchQuery]);

  // Delete all messages from a guest
  const handleDeleteAllGuestMessages = async (guest: GuestInfo) => {
    setIsDeletingAll(true);
    setError(null);
    try {
      const guestMessages = textPosts.filter(p => p.guestId === guest.guestId);
      const deletePromises = guestMessages.map(message => 
        deleteDoc(doc(db, 'posts', message.id))
      );
      
      await Promise.all(deletePromises);
      
      // Messages will be removed via real-time listener
      setGuestToDeleteAll(null);
      setSearchQuery(''); // Clear search after deletion
      setSelectedGuestId(null); // Clear selection after deletion
    } catch (error) {
      setError('Failed to delete all messages');
    } finally {
      setIsDeletingAll(false);
    }
  };

  // Styles
  const containerStyle: React.CSSProperties = {
    padding: '20px',
    maxHeight: '70vh',
    overflowY: 'auto' as const,
    direction: 'rtl'
  };

  const messagesListStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    marginTop: '20px'
  };

  const messageCardStyle: React.CSSProperties = {
    backgroundColor: '#fff',
    border: '1px solid #e0e0e0',
    borderRadius: '12px',
    padding: '16px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    transition: 'box-shadow 0.2s',
    position: 'relative' as const
  };

  const messageCardHiddenStyle: React.CSSProperties = {
    ...messageCardStyle,
    opacity: 0.6,
    backgroundColor: '#f5f5f5'
  };

  const messageHeaderStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '8px',
    gap: '12px'
  };

  const messageAuthorStyle: React.CSSProperties = {
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '4px'
  };

  const messageContentStyle: React.CSSProperties = {
    fontSize: '15px',
    color: '#666',
    lineHeight: '1.5',
    marginBottom: '8px',
    wordWrap: 'break-word' as const
  };

  const messageTimeStyle: React.CSSProperties = {
    fontSize: '12px',
    color: '#999',
    marginTop: '8px'
  };

  const actionButtonsStyle: React.CSSProperties = {
    display: 'flex',
    gap: '8px',
    marginTop: '12px',
    justifyContent: 'flex-end'
  };

  const buttonStyle: React.CSSProperties = {
    padding: '6px 12px',
    border: 'none',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s ease'
  };

  const hideButtonStyle: React.CSSProperties = {
    ...buttonStyle,
    backgroundColor: '#ff9800',
    color: 'white'
  };

  const unhideButtonStyle: React.CSSProperties = {
    ...buttonStyle,
    backgroundColor: '#4CAF50',
    color: 'white'
  };

  const deleteButtonStyle: React.CSSProperties = {
    ...buttonStyle,
    backgroundColor: '#f44336',
    color: 'white'
  };

  const hiddenBadgeStyle: React.CSSProperties = {
    display: 'inline-block',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: 'bold',
    backgroundColor: '#ff9800',
    color: 'white',
    marginRight: '8px'
  };

  const emptyStateStyle: React.CSSProperties = {
    textAlign: 'center' as const,
    padding: '60px 20px',
    color: '#666'
  };

  const emptyIconStyle: React.CSSProperties = {
    fontSize: '48px',
    marginBottom: '16px',
    opacity: 0.5
  };

  const emptyTitleStyle: React.CSSProperties = {
    fontSize: '18px',
    fontWeight: 'bold',
    marginBottom: '8px'
  };

  const emptyDescriptionStyle: React.CSSProperties = {
    fontSize: '14px',
    lineHeight: '1.5'
  };

  const infoBoxStyle: React.CSSProperties = {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '20px',
    marginBottom: '20px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    textAlign: 'right' as const
  };

  const infoTitleStyle: React.CSSProperties = {
    fontSize: '18px',
    fontWeight: 'bold',
    margin: 0,
    marginBottom: '12px',
    textAlign: 'right' as const
  };

  const infoDescriptionStyle: React.CSSProperties = {
    fontSize: '14px',
    color: '#666',
    marginBottom: '12px',
    textAlign: 'right' as const,
    lineHeight: '1.5'
  };

  const infoStatsStyle: React.CSSProperties = {
    fontSize: '14px',
    color: '#666',
    textAlign: 'right' as const
  };

  const paginationStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: '20px',
    gap: '10px'
  };

  const paginationButtonStyle: React.CSSProperties = {
    padding: '8px 12px',
    border: '1px solid #ddd',
    backgroundColor: 'white',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'background-color 0.2s ease'
  };

  const paginationButtonActiveStyle: React.CSSProperties = {
    backgroundColor: '#4CAF50',
    color: 'white',
    borderColor: '#4CAF50'
  };

  const paginationButtonDisabledStyle: React.CSSProperties = {
    backgroundColor: '#f5f5f5',
    color: '#ccc',
    cursor: 'not-allowed',
    borderColor: '#e0e0e0'
  };

  const paginationInfoStyle: React.CSSProperties = {
    fontSize: '14px',
    color: '#666',
    margin: '0 10px'
  };

  const deleteModalStyle: React.CSSProperties = {
    position: 'fixed' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000
  };

  const deleteModalContentStyle: React.CSSProperties = {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '30px',
    maxWidth: '400px',
    width: '90%',
    textAlign: 'center' as const,
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)'
  };

  const deleteModalTitleStyle: React.CSSProperties = {
    fontSize: '18px',
    fontWeight: 'bold',
    marginBottom: '20px',
    color: '#333'
  };

  const deleteModalButtonsStyle: React.CSSProperties = {
    display: 'flex',
    gap: '15px',
    justifyContent: 'center'
  };

  const deleteModalButtonStyle: React.CSSProperties = {
    padding: '12px 24px',
    border: 'none',
    borderRadius: '6px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s ease'
  };

  const deleteModalButtonYesStyle: React.CSSProperties = {
    ...deleteModalButtonStyle,
    backgroundColor: '#dc3545',
    color: 'white'
  };

  const deleteModalButtonNoStyle: React.CSSProperties = {
    ...deleteModalButtonStyle,
    backgroundColor: '#6c757d',
    color: 'white'
  };

  const deleteModalButtonDisabledStyle: React.CSSProperties = {
    opacity: 0.6,
    cursor: 'not-allowed'
  };

  if (isLoading) {
    return (
      <div style={emptyStateStyle}>
        <div style={emptyIconStyle}>💬</div>
        <div>טוען הודעות...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={emptyStateStyle}>
        <div style={emptyIconStyle}>⚠️</div>
        <div style={emptyTitleStyle}>שגיאה בטעינת הודעות</div>
        <div style={emptyDescriptionStyle}>{error}</div>
      </div>
    );
  }

  if (textPosts.length === 0) {
    return (
      <div style={emptyStateStyle}>
        <div style={emptyIconStyle}>💬</div>
        <div style={emptyTitleStyle}>אין הודעות עדיין</div>
        <div style={emptyDescriptionStyle}>
          הודעות טקסט שהועלו על ידי אורחים יופיעו כאן לאחר אישורן.
        </div>
      </div>
    );
  }

  // Show empty state if selected guest has no messages
  if (selectedGuestId && filteredMessages.length === 0) {
    const selectedGuest = uniqueGuests.find(g => g.guestId === selectedGuestId);
    return (
      <div style={containerStyle}>
        {/* Search Guest Section */}
        <div style={infoBoxStyle}>
          <h3 style={infoTitleStyle}>חיפוש אורח למחיקת כל ההודעות</h3>
          
          <div style={{ marginBottom: '15px' }}>
            <input
              type="text"
              placeholder="חפש אורח לפי שם..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 15px',
                border: '1px solid #ddd',
                borderRadius: '8px',
                fontSize: '14px',
                direction: 'rtl',
                textAlign: 'right',
                outline: 'none',
                transition: 'border-color 0.2s ease'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#4CAF50';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#ddd';
              }}
            />
          </div>

          {filteredGuests.length > 0 && (
            <div style={{ marginTop: '15px' }}>
              <div style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '10px', color: '#333' }}>
                אורחים נמצאו ({filteredGuests.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto' }}>
                {filteredGuests.map(guest => (
                  <div
                    key={guest.guestId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px',
                      backgroundColor: selectedGuestId === guest.guestId ? '#e3f2fd' : '#f5f5f5',
                      borderRadius: '6px',
                      border: selectedGuestId === guest.guestId ? '2px solid #2196F3' : '1px solid #e0e0e0',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    onClick={() => setSelectedGuestId(guest.guestId)}
                  >
                    <div style={{ flex: 1, textAlign: 'right' }}>
                      <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#333' }}>
                        {guest.guestName}
                        {selectedGuestId === guest.guestId && (
                          <span style={{ marginRight: '8px', fontSize: '12px', color: '#2196F3' }}>
                            ✓ נבחר
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                        {guest.messageCount} הודע{guest.messageCount !== 1 ? 'ות' : 'ה'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedGuestId(guest.guestId);
                        }}
                        style={{
                          ...buttonStyle,
                          backgroundColor: selectedGuestId === guest.guestId ? '#2196F3' : '#4CAF50',
                          color: 'white',
                          fontSize: '12px',
                          padding: '8px 16px'
                        }}
                        title="הצג הודעות"
                      >
                        👁️ הצג הודעות
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setGuestToDeleteAll(guest);
                        }}
                        style={{
                          ...buttonStyle,
                          backgroundColor: '#f44336',
                          color: 'white',
                          fontSize: '12px',
                          padding: '8px 16px'
                        }}
                        title="מחק כל ההודעות"
                      >
                        🗑️ מחק הכל
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {searchQuery.trim() && filteredGuests.length === 0 && (
            <div style={{ marginTop: '15px', padding: '12px', backgroundColor: '#fff3cd', borderRadius: '6px', textAlign: 'right', fontSize: '14px', color: '#856404' }}>
              לא נמצאו אורחים התואמים לחיפוש "{searchQuery}"
            </div>
          )}
        </div>

        {/* Messages Info Box */}
        <div style={infoBoxStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ ...infoTitleStyle, margin: 0 }}>
              הודעות של {selectedGuest?.guestName || ''} (0 הודעות)
            </h3>
            <button
              onClick={() => {
                setSelectedGuestId(null);
                setSearchQuery('');
              }}
              style={{
                ...buttonStyle,
                backgroundColor: '#6c757d',
                color: 'white',
                fontSize: '12px',
                padding: '6px 12px'
              }}
              title="הצג כל ההודעות"
            >
              ✕ נקה סינון
            </button>
          </div>
        </div>

        <div style={emptyStateStyle}>
          <div style={emptyIconStyle}>💬</div>
          <div style={emptyTitleStyle}>אין הודעות לאורח זה</div>
          <div style={emptyDescriptionStyle}>
            לא נמצאו הודעות עבור {selectedGuest?.guestName || 'האורח הנבחר'}.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      {/* Search Guest Section */}
      <div style={infoBoxStyle}>
        <h3 style={infoTitleStyle}>חיפוש אורח למחיקת כל ההודעות</h3>
        
        <div style={{ marginBottom: '15px' }}>
          <input
            type="text"
            placeholder="חפש אורח לפי שם..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 15px',
              border: '1px solid #ddd',
              borderRadius: '8px',
              fontSize: '14px',
              direction: 'rtl',
              textAlign: 'right',
              outline: 'none',
              transition: 'border-color 0.2s ease'
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#4CAF50';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = '#ddd';
            }}
          />
        </div>

        {filteredGuests.length > 0 && (
          <div style={{ marginTop: '15px' }}>
            <div style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '10px', color: '#333' }}>
              אורחים נמצאו ({filteredGuests.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto' }}>
              {filteredGuests.map(guest => (
                <div
                  key={guest.guestId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px',
                    backgroundColor: selectedGuestId === guest.guestId ? '#e3f2fd' : '#f5f5f5',
                    borderRadius: '6px',
                    border: selectedGuestId === guest.guestId ? '2px solid #2196F3' : '1px solid #e0e0e0',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  onClick={() => setSelectedGuestId(guest.guestId)}
                >
                  <div style={{ flex: 1, textAlign: 'right' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#333' }}>
                      {guest.guestName}
                      {selectedGuestId === guest.guestId && (
                        <span style={{ marginRight: '8px', fontSize: '12px', color: '#2196F3' }}>
                          ✓ נבחר
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                      {guest.messageCount} הודע{guest.messageCount !== 1 ? 'ות' : 'ה'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedGuestId(guest.guestId);
                      }}
                      style={{
                        ...buttonStyle,
                        backgroundColor: selectedGuestId === guest.guestId ? '#2196F3' : '#4CAF50',
                        color: 'white',
                        fontSize: '12px',
                        padding: '8px 16px'
                      }}
                      title="הצג הודעות"
                    >
                      👁️ הצג הודעות
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setGuestToDeleteAll(guest);
                      }}
                      style={{
                        ...buttonStyle,
                        backgroundColor: '#f44336',
                        color: 'white',
                        fontSize: '12px',
                        padding: '8px 16px'
                      }}
                      title="מחק כל ההודעות"
                    >
                      🗑️ מחק הכל
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {searchQuery.trim() && filteredGuests.length === 0 && (
          <div style={{ marginTop: '15px', padding: '12px', backgroundColor: '#fff3cd', borderRadius: '6px', textAlign: 'right', fontSize: '14px', color: '#856404' }}>
            לא נמצאו אורחים התואמים לחיפוש "{searchQuery}"
          </div>
        )}
      </div>

      {/* Messages Info Box */}
      <div style={infoBoxStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ ...infoTitleStyle, margin: 0 }}>
            {selectedGuestId 
              ? `הודעות של ${uniqueGuests.find(g => g.guestId === selectedGuestId)?.guestName || ''} (${filteredMessages.length} הודע${filteredMessages.length !== 1 ? 'ות' : 'ה'})`
              : `הודעות האירוע (${textPosts.length} הודע${textPosts.length !== 1 ? 'ות' : 'ה'})`
            }
          </h3>
          {selectedGuestId && (
            <button
              onClick={() => {
                setSelectedGuestId(null);
                setSearchQuery('');
              }}
              style={{
                ...buttonStyle,
                backgroundColor: '#6c757d',
                color: 'white',
                fontSize: '12px',
                padding: '6px 12px'
              }}
              title="הצג כל ההודעות"
            >
              ✕ נקה סינון
            </button>
          )}
        </div>
        
        <p style={infoDescriptionStyle}>
          {selectedGuestId 
            ? 'הודעות של האורח הנבחר'
            : 'כאן תוכלו לצפות, להסתיר ולמחוק הודעות טקסט שהועלו לדף האירוע שלכם'
          }
        </p>
        
        {totalPages > 1 && (
          <div style={infoStatsStyle}>
            מציג {startIndex + 1}-{Math.min(endIndex, filteredMessages.length)} מתוך {filteredMessages.length}
          </div>
        )}
      </div>

      {/* Messages List */}
      <div style={messagesListStyle}>
        {currentMessages.map((post) => {
          const isHidden = post.status === 'hidden';
          return (
            <div
              key={post.id}
              style={isHidden ? messageCardHiddenStyle : messageCardStyle}
            >
              <div style={messageHeaderStyle}>
                <div style={{ flex: 1 }}>
                  {isHidden && (
                    <span style={hiddenBadgeStyle}>👁️‍🗨️ מוסתר</span>
                  )}
                  <div style={messageAuthorStyle}>
                    {post.guestName}
                    {post.uploaderType === 'VENDOR_UPLOADER' && (
                      <span style={{ 
                        fontSize: '12px', 
                        color: '#666', 
                        marginRight: '8px',
                        fontWeight: 'normal'
                      }}>
                        🏢 ספק
                      </span>
                    )}
                  </div>
                  <div style={messageContentStyle}>
                    {post.content}
                  </div>
                  <div style={messageTimeStyle}>
                    {formatPostTime(post.createdAt)}
                  </div>
                </div>
              </div>
              
              <div style={actionButtonsStyle}>
                <button
                  onClick={() => setMessageToHide(post)}
                  style={isHidden ? unhideButtonStyle : hideButtonStyle}
                  title={isHidden ? 'הצג הודעה' : 'הסתר הודעה'}
                >
                  {isHidden ? '👁️ הצג' : '👁️‍🗨️ הסתר'}
                </button>
                <button
                  onClick={() => setMessageToDelete(post)}
                  style={deleteButtonStyle}
                  title="מחק הודעה"
                >
                  🗑️ מחק
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div style={paginationStyle}>
          <button
            style={{
              ...paginationButtonStyle,
              ...(currentPage === 1 ? paginationButtonDisabledStyle : {})
            }}
            onClick={goToPreviousPage}
            disabled={currentPage === 1}
          >
            ← קודם
          </button>
          
          <div style={paginationInfoStyle}>
            עמוד {currentPage} מתוך {totalPages}
          </div>
          
          {/* Page numbers */}
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
            // Show first page, last page, current page, and pages around current page
            const shouldShow = 
              page === 1 || 
              page === totalPages || 
              Math.abs(page - currentPage) <= 1;
            
            if (!shouldShow) {
              // Show ellipsis for gaps
              if (page === 2 && currentPage > 3) {
                return <span key={`ellipsis-start`} style={{ margin: '0 5px' }}>...</span>;
              }
              if (page === totalPages - 1 && currentPage < totalPages - 2) {
                return <span key={`ellipsis-end`} style={{ margin: '0 5px' }}>...</span>;
              }
              return null;
            }
            
            return (
              <button
                key={page}
                style={{
                  ...paginationButtonStyle,
                  ...(page === currentPage ? paginationButtonActiveStyle : {})
                }}
                onClick={() => goToPage(page)}
              >
                {page}
              </button>
            );
          })}
          
          <button
            style={{
              ...paginationButtonStyle,
              ...(currentPage === totalPages ? paginationButtonDisabledStyle : {})
            }}
            onClick={goToNextPage}
            disabled={currentPage === totalPages}
          >
            הבא →
          </button>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {messageToDelete && (
        <div style={deleteModalStyle}>
          <div style={deleteModalContentStyle}>
            <div style={deleteModalTitleStyle}>
              האם תרצה למחוק את ההודעה?
            </div>
            <div style={{ marginBottom: '20px', padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '6px', textAlign: 'right' }}>
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>{messageToDelete.guestName}</div>
              <div style={{ fontSize: '14px', color: '#666' }}>{messageToDelete.content}</div>
            </div>
            <div style={deleteModalButtonsStyle}>
              <button
                style={{
                  ...deleteModalButtonYesStyle,
                  ...(isDeleting ? deleteModalButtonDisabledStyle : {})
                }}
                onClick={confirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? 'מוחק...' : 'כן'}
              </button>
              <button
                style={deleteModalButtonNoStyle}
                onClick={cancelDelete}
                disabled={isDeleting}
              >
                לא
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hide/Unhide Confirmation Modal */}
      {messageToHide && (
        <div style={deleteModalStyle}>
          <div style={deleteModalContentStyle}>
            <div style={deleteModalTitleStyle}>
              {messageToHide.status === 'hidden' 
                ? 'האם תרצה להציג את ההודעה בלוח הזמנים?'
                : 'האם תרצה להסתיר את ההודעה מלוח הזמנים?'}
            </div>
            <div style={{ marginBottom: '20px', padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '6px', textAlign: 'right' }}>
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>{messageToHide.guestName}</div>
              <div style={{ fontSize: '14px', color: '#666' }}>{messageToHide.content}</div>
            </div>
            <div style={deleteModalButtonsStyle}>
              <button
                style={{
                  ...deleteModalButtonStyle,
                  backgroundColor: messageToHide.status === 'hidden' ? '#4CAF50' : '#ff9800',
                  color: 'white',
                  ...(isTogglingHide ? deleteModalButtonDisabledStyle : {})
                }}
                onClick={confirmToggleHide}
                disabled={isTogglingHide}
              >
                {isTogglingHide ? 'מעדכן...' : 'כן'}
              </button>
              <button
                style={deleteModalButtonNoStyle}
                onClick={cancelToggleHide}
                disabled={isTogglingHide}
              >
                לא
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete All Guest Messages Confirmation Modal */}
      {guestToDeleteAll && (
        <div style={deleteModalStyle}>
          <div style={deleteModalContentStyle}>
            <div style={deleteModalTitleStyle}>
              האם תרצה למחוק את כל ההודעות של {guestToDeleteAll.guestName}?
            </div>
            <div style={{ marginBottom: '20px', padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '6px', textAlign: 'right' }}>
              <div style={{ fontSize: '14px', color: '#666' }}>
                פעולה זו תמחק {guestToDeleteAll.messageCount} הודע{guestToDeleteAll.messageCount !== 1 ? 'ות' : 'ה'} ולא ניתן לבטל אותה.
              </div>
            </div>
            <div style={deleteModalButtonsStyle}>
              <button
                style={{
                  ...deleteModalButtonYesStyle,
                  ...(isDeletingAll ? deleteModalButtonDisabledStyle : {})
                }}
                onClick={() => handleDeleteAllGuestMessages(guestToDeleteAll)}
                disabled={isDeletingAll}
              >
                {isDeletingAll ? 'מוחק...' : 'כן, מחק הכל'}
              </button>
              <button
                style={deleteModalButtonNoStyle}
                onClick={() => setGuestToDeleteAll(null)}
                disabled={isDeletingAll}
              >
                ביטול
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MessagesTab;

