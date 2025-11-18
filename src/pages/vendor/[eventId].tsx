/**
 * Vendor Event Dashboard
 * 
 * Dashboard for vendors to manage their contributions to an event
 * Route: /vendor/[eventId]
 */

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/hooks/useAuth';
import { db } from '@/lib/firebaseConfig';
import { 
  doc, 
  getDoc, 
  collection, 
  query, 
  where, 
  getDocs,
  orderBy,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';
import { isEventVendor } from '@/utils/eventMemberships';
import { LoadingState } from '@/features/ui';
import Link from 'next/link';
import { VendorNav } from '@/features/auth';

interface EventData {
  id: string;
  name: string;
  date: string;
  type: string;
  location: string;
  vendorModerationEnabled?: boolean;
}

interface VendorPost {
  id: string;
  content: string;
  guestName: string;
  createdAt: any;
  type: string;
  imageUrl?: string;
  status: string;
}

export default function VendorEventPage() {
  const router = useRouter();
  const { eventId } = router.query;
  const { user, loading: authLoading, profile } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [event, setEvent] = useState<EventData | null>(null);
  const [isVendor, setIsVendor] = useState(false);
  const [vendorPosts, setVendorPosts] = useState<VendorPost[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  // Photo upload states
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  
  // Batch delete states
  const [selectedPosts, setSelectedPosts] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  
  // Logo upload states
  const [vendorLogo, setVendorLogo] = useState<any>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoFileInputRef = useRef<HTMLInputElement>(null);

  // Check authentication and vendor status
  useEffect(() => {
    if (!authLoading && !user) {
      router.push(`/login?redirect=/vendor/${eventId}`);
    }
  }, [authLoading, user, eventId, router]);

  // Load event data and verify vendor status
  useEffect(() => {
    if (authLoading || !user || !eventId) return;

    loadEventData();
  }, [authLoading, user, eventId]);

  const loadEventData = async () => {
    if (!eventId || typeof eventId !== 'string' || !user) return;

    setLoading(true);
    setError(null);

    try {
      // Check if user is a vendor for this event
      const vendorStatus = await isEventVendor(eventId, user.uid);
      
      if (!vendorStatus) {
        setError('You are not authorized to access this event. You must be invited as a vendor.');
        setLoading(false);
        return;
      }
      
      setIsVendor(true);

      // Load event data
      const eventRef = doc(db, 'events', eventId);
      const eventSnap = await getDoc(eventRef);
      
      if (!eventSnap.exists()) {
        setError('Event not found');
        setLoading(false);
        return;
      }

      const eventData = eventSnap.data();
      setEvent({
        id: eventSnap.id,
        name: eventData.name,
        date: eventData.date,
        type: eventData.type,
        location: eventData.location,
        vendorModerationEnabled: eventData.vendorModerationEnabled !== undefined ? eventData.vendorModerationEnabled : true
      });

      // Load vendor's posts for this event
      await loadVendorPosts(eventId, user.uid);
      
      // Load vendor logo
      await loadVendorLogo(eventId, user.uid);

    } catch (err: any) {
      console.error('Error loading event data:', err);
      setError(err.message || 'Failed to load event data');
    } finally {
      setLoading(false);
    }
  };

  const loadVendorPosts = async (eventId: string, userId: string) => {
    try {
      const postsRef = collection(db, 'posts');
      const q = query(
        postsRef,
        where('eventId', '==', eventId),
        where('uploaderId', '==', userId),
        orderBy('createdAt', 'desc')
      );

      const querySnapshot = await getDocs(q);
      const posts: VendorPost[] = [];
      
      querySnapshot.forEach((doc) => {
        posts.push({
          id: doc.id,
          ...doc.data()
        } as VendorPost);
      });

      setVendorPosts(posts);
    } catch (err) {
      console.error('Error loading vendor posts:', err);
      // Don't fail the entire page load if posts can't be loaded
    }
  };

  const loadVendorLogo = async (eventId: string, userId: string) => {
    try {
      const response = await fetch(`/api/vendor-logos/list?eventId=${eventId}`);
      if (response.ok) {
        const data = await response.json();
        const myLogo = data.logos?.find((logo: any) => logo.vendorId === userId);
        setVendorLogo(myLogo || null);
      }
    } catch (err) {
      console.error('Error loading vendor logo:', err);
    }
  };

  const handleLogoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setLogoFile(files[0]);
      setError(null);
    }
  };

  const handleLogoUpload = async () => {
    if (!logoFile || !user || !eventId || typeof eventId !== 'string') {
      setError('אנא בחר קובץ לוגו');
      return;
    }

    setUploadingLogo(true);
    setError(null);
    setUploadSuccess(null);

    try {
      // Step 1: Get presigned upload URL from R2
      const urlResponse = await fetch('/api/r2/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: eventId,
          contentType: logoFile.type,
          uploadType: 'vendor-logo'
        }),
      });

      if (!urlResponse.ok) {
        throw new Error('Failed to get upload URL');
      }

      const { uploadUrl, publicUrl } = await urlResponse.json();

      // Step 2: Upload file directly to R2
      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        body: logoFile,
        headers: {
          'Content-Type': logoFile.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload logo to R2');
      }

      // Step 3: Delete old logo if exists
      if (vendorLogo?.id) {
        try {
          await fetch('/api/vendor-logos/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              eventId,
              logoId: vendorLogo.id,
            }),
          });
        } catch (err) {
          console.warn('Error deleting old logo:', err);
        }
      }

      // Step 4: Save logo metadata to Firestore
      const saveResponse = await fetch('/api/vendor-logos/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          vendorId: user.uid,
          vendorEmail: user.email || profile?.email || '',
          logoUrl: publicUrl,
        }),
      });

      if (!saveResponse.ok) {
        const data = await saveResponse.json();
        throw new Error(data.error || 'Failed to save logo');
      }

      setUploadSuccess('הלוגו הועלה בהצלחה!');
      setLogoFile(null);
      if (logoFileInputRef.current) {
        logoFileInputRef.current.value = '';
      }
      await loadVendorLogo(eventId, user.uid);
      
      setTimeout(() => setUploadSuccess(null), 5000);
    } catch (err: any) {
      setError(err.message || 'Failed to upload logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleDeleteLogo = async () => {
    if (!vendorLogo || !confirm('האם אתה בטוח שברצונך למחוק את הלוגו?')) {
      return;
    }

    setError(null);
    setUploadSuccess(null);

    try {
      const response = await fetch('/api/vendor-logos/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          logoId: vendorLogo.id,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete logo');
      }

      setUploadSuccess('הלוגו נמחק בהצלחה!');
      setVendorLogo(null);
      
      if (eventId && typeof eventId === 'string' && user) {
        await loadVendorLogo(eventId, user.uid);
      }
      
      setTimeout(() => setUploadSuccess(null), 5000);
    } catch (err: any) {
      setError(err.message || 'Failed to delete logo');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setSelectedFiles(files);
    setUploadSuccess(null);
  };

  const handleCameraCapture = () => {
    cameraInputRef.current?.click();
  };

  const handleCameraSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setSelectedFiles(files);
      setUploadSuccess(null);
    }
    // Reset camera input so it can be used again
    if (cameraInputRef.current) {
      cameraInputRef.current.value = '';
    }
  };

  const handleUpload = async () => {
    if (!selectedFiles.length || !user || !eventId || typeof eventId !== 'string') return;
    
    setUploading(true);
    setError(null);
    setUploadSuccess(null);
    setUploadProgress(0);

    try {
      // Fetch fresh event data to ensure we have the latest vendorModerationEnabled setting
      const eventRef = doc(db, 'events', eventId);
      const eventSnap = await getDoc(eventRef);
      
      if (!eventSnap.exists()) {
        throw new Error('Event not found');
      }
      
      const eventData = eventSnap.data();
      // Determine post status based on vendorModerationEnabled setting
      // If vendorModerationEnabled is false, use 'approved' to go directly to carousel
      // If vendorModerationEnabled is true or undefined, use 'pending' for approval
      const vendorModerationEnabled = eventData.vendorModerationEnabled !== undefined ? eventData.vendorModerationEnabled : true;
      const postStatus = vendorModerationEnabled ? 'pending' : 'approved';
      
      const totalFiles = selectedFiles.length;
      
      for (let i = 0; i < totalFiles; i++) {
        const file = selectedFiles[i];
        
        // Update progress for current file
        const fileProgress = ((i / totalFiles) * 100);
        setUploadProgress(Math.round(fileProgress));
        
        // Step 1: Get presigned upload URL from R2
        const urlResponse = await fetch('/api/r2/upload-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            eventId: eventId,
            uploadType: 'vendor'
          }),
        });

        if (!urlResponse.ok) {
          throw new Error('Failed to get upload URL');
        }

        const { uploadUrl, publicUrl } = await urlResponse.json();

        // Step 2: Upload file directly to R2
        const uploadResponse = await fetch(uploadUrl, {
          method: 'PUT',
          body: file,
          headers: {
            'Content-Type': file.type,
          },
        });

        if (!uploadResponse.ok) {
          throw new Error('Failed to upload to R2');
        }

        // Step 3: Create post in Firestore with the determined status
        await addDoc(collection(db, 'posts'), {
          eventId,
          uploaderId: user.uid,
          uploaderType: 'VENDOR_UPLOADER',
          type: 'image',
          imageUrl: publicUrl,
          content: '',
          guestName: profile?.name || user.email || 'Vendor',
          status: postStatus,
          createdAt: serverTimestamp(),
        });
      }

      setUploadProgress(100);
      setUploadSuccess(`${totalFiles} תמונות הועלו בהצלחה!`);
      setSelectedFiles([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      // Reload vendor posts
      await loadVendorPosts(eventId, user.uid);
      
    } catch (err: any) {
      console.error('Upload error:', err);
      setError(err.message || 'Failed to upload photos');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('he-IL');
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm('האם אתה בטוח שברצונך למחוק תמונה זו?')) return;
    
    try {
      const response = await fetch('/api/posts/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          postId, 
          userId: user?.uid 
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete post');
      }

      // Remove post from local state
      setVendorPosts(prev => prev.filter(post => post.id !== postId));
      setUploadSuccess('התמונה נמחקה בהצלחה');
      
      // Clear success message after 3 seconds
      setTimeout(() => setUploadSuccess(null), 3000);
    } catch (err: any) {
      console.error('Error deleting post:', err);
      setError(err.message || 'Failed to delete post');
      
      // Clear error message after 5 seconds
      setTimeout(() => setError(null), 5000);
    }
  };

  const togglePostSelection = (postId: string) => {
    setSelectedPosts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(postId)) {
        newSet.delete(postId);
      } else {
        newSet.add(postId);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    if (selectedPosts.size === vendorPosts.length) {
      setSelectedPosts(new Set());
    } else {
      setSelectedPosts(new Set(vendorPosts.map(post => post.id)));
    }
  };

  const handleBatchDelete = async () => {
    if (selectedPosts.size === 0) return;
    
    if (!confirm(`האם אתה בטוח שברצונך למחוק ${selectedPosts.size} תמונות?`)) return;
    
    setDeleting(true);
    setError(null);
    
    try {
      const deletePromises = Array.from(selectedPosts).map(postId =>
        fetch('/api/posts/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ postId, userId: user?.uid })
        })
      );

      const results = await Promise.all(deletePromises);
      const failedDeletes = results.filter(r => !r.ok);
      
      if (failedDeletes.length > 0) {
        throw new Error(`נכשלה מחיקת ${failedDeletes.length} תמונות`);
      }

      // Remove deleted posts from local state
      setVendorPosts(prev => prev.filter(post => !selectedPosts.has(post.id)));
      setSelectedPosts(new Set());
      setUploadSuccess(`${selectedPosts.size} תמונות נמחקו בהצלחה`);
      
      setTimeout(() => setUploadSuccess(null), 3000);
    } catch (err: any) {
      console.error('Batch delete error:', err);
      setError(err.message || 'Failed to delete posts');
      setTimeout(() => setError(null), 5000);
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusStyles: Record<string, React.CSSProperties> = {
      approved: { backgroundColor: '#4CAF50', color: 'white' },
      pending: { backgroundColor: '#FF9800', color: 'white' },
      rejected: { backgroundColor: '#f44336', color: 'white' }
    };

    const statusText: Record<string, string> = {
      approved: 'אושר',
      pending: 'ממתין לאישור',
      rejected: 'נדחה'
    };

    return (
      <span style={{
        ...statusStyles[status] || {},
        padding: '4px 12px',
        borderRadius: '12px',
        fontSize: '12px',
        fontWeight: 'bold'
      }}>
        {statusText[status] || status}
      </span>
    );
  };

  // Show loading state
  if (loading || authLoading) {
    return (
      <>
        <VendorNav />
        <LoadingState srText="טוען נתוני אירוע..." />
      </>
    );
  }

  // Show error state
  if (error || !isVendor) {
    return (
      <>
        <VendorNav />
        <div style={styles.container}>
          <div style={styles.errorCard}>
            <div style={styles.errorIcon}>⚠️</div>
            <h1 style={styles.errorTitle}>שגיאה</h1>
            <p style={styles.errorText}>{error || 'Unauthorized'}</p>
            <Link href="/vendor" style={styles.link}>
              חזור לפורטל ספקים
            </Link>
          </div>
        </div>
      </>
    );
  }

  // Show vendor dashboard
  return (
    <>
      <VendorNav />
      <div style={styles.container} dir="rtl">
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>{event?.name}</h1>
            <div style={styles.metadata}>
              <span>{event?.type}</span>
              <span style={styles.separator}>•</span>
              <span>{event?.date}</span>
              <span style={styles.separator}>•</span>
              <span>{event?.location}</span>
            </div>
          </div>
          <div style={styles.vendorBadge}>
            ספק
          </div>
        </div>

        {/* Upload Section */}
        <div style={styles.uploadSection}>
              <h2 style={styles.sectionTitle}>העלאת תמונות</h2>
          
          {error && (
            <div style={styles.errorBanner}>
              ⚠️ {error}
            </div>
          )}
          
          {uploadSuccess && (
            <div style={styles.successBanner}>
              ✓ {uploadSuccess}
            </div>
          )}
          
          <div style={styles.uploadContainer}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileSelect}
              style={styles.fileInput}
              id="vendor-file-upload"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleCameraSelect}
              style={styles.fileInput}
              id="vendor-camera-capture"
            />
            <div style={styles.uploadButtons}>
              <label htmlFor="vendor-file-upload" style={styles.fileLabel}>
                📷 בחר מתמונות
              </label>
              <button
                type="button"
                onClick={handleCameraCapture}
                style={styles.cameraButton}
              >
                📸 צלם תמונה
              </button>
            </div>
            
            {selectedFiles.length > 0 && (
              <div style={styles.selectedFiles}>
                <span>{selectedFiles.length} קבצים נבחרו</span>
                <button
                  onClick={handleUpload}
                  disabled={uploading}
                  style={{
                    ...styles.uploadButton,
                    opacity: uploading ? 0.6 : 1,
                    cursor: uploading ? 'not-allowed' : 'pointer'
                  }}
                >
                  {uploading ? `מעלה... ${uploadProgress}%` : 'העלה תמונות'}
                </button>
              </div>
            )}
            
            {uploading && (
              <div style={styles.progressBar}>
                <div style={{
                  ...styles.progressFill,
                  width: `${uploadProgress}%`
                }} />
              </div>
            )}
          </div>
        </div>

            <div style={styles.section}>
              <div style={styles.sectionHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <h2 style={styles.sectionTitle}>התכנים שלי</h2>
                  <span style={styles.badge}>{vendorPosts.length}</span>
                </div>
                {vendorPosts.length > 0 && (
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <label style={styles.selectAllLabel}>
                      <input
                        type="checkbox"
                        checked={selectedPosts.size === vendorPosts.length && vendorPosts.length > 0}
                        onChange={toggleSelectAll}
                        style={styles.checkbox}
                      />
                      <span style={{ marginRight: '6px' }}>בחר הכל</span>
                    </label>
                    {selectedPosts.size > 0 && (
                      <button
                        onClick={handleBatchDelete}
                        disabled={deleting}
                        style={{
                          ...styles.batchDeleteButton,
                          opacity: deleting ? 0.6 : 1
                        }}
                      >
                        {deleting ? 'מוחק...' : `🗑️ מחק ${selectedPosts.size} תמונות`}
                      </button>
                    )}
                  </div>
                )}
              </div>

          {vendorPosts.length === 0 ? (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>📸</div>
              <p style={styles.emptyText}>טרם העלת תכנים לאירוע זה</p>
              <p style={styles.emptyHint}>
                השתמש בכפתור "העלאת תמונות" למעלה כדי להתחיל להעלות תמונות
              </p>
            </div>
          ) : (
            <div style={styles.postsList}>
              {vendorPosts.map((post) => (
                <div key={post.id} style={styles.postCard}>
                  {post.type === 'image' && post.imageUrl && (
                    <div style={styles.postImageContainer}>
                      <img 
                        src={post.imageUrl} 
                        alt="Post" 
                        style={styles.image}
                      />
                      <input
                        type="checkbox"
                        checked={selectedPosts.has(post.id)}
                        onChange={() => togglePostSelection(post.id)}
                        style={styles.postCheckbox}
                        onClick={(e) => e.stopPropagation()}
                      />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeletePost(post.id);
                        }}
                        style={styles.deleteButton}
                        title="מחק תמונה"
                      >
                        🗑️
                      </button>
                    </div>
                  )}
                  <div style={styles.postContent}>
                    {post.content && (
                      <p style={styles.postText}>{post.content}</p>
                    )}
                    <div style={styles.postMeta}>
                      <span>{formatDate(post.createdAt)}</span>
                      <span style={styles.separator}>•</span>
                      {getStatusBadge(post.status)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Logo Upload Section */}
        <div style={styles.uploadSection}>
          <h2 style={styles.sectionTitle}>לוגו ספק</h2>
          <p style={{ color: '#666', marginBottom: '20px', fontSize: '14px' }}>
            העלה את הלוגו שלך שיוצג בקרוסלה בתחתית המסך במהלך האירוע (לוגו אחד בלבד)
          </p>

          {error && (
            <div style={styles.errorBanner}>
              ⚠️ {error}
            </div>
          )}
          
          {uploadSuccess && (
            <div style={styles.successBanner}>
              ✓ {uploadSuccess}
            </div>
          )}

          {vendorLogo ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '20px', backgroundColor: '#f9f9f9', borderRadius: '8px' }}>
              <img 
                src={vendorLogo.logoUrl} 
                alt="Vendor logo"
                style={{ 
                  maxHeight: '60px', 
                  maxWidth: '150px', 
                  objectFit: 'contain',
                  backgroundColor: 'white',
                  padding: '10px',
                  borderRadius: '4px'
                }}
              />
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontWeight: 'bold', color: '#333' }}>לוגו נוכחי</p>
                <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#666' }}>
                  הועלה: {formatDate(vendorLogo.uploadedAt)}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <input
                  ref={logoFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoFileSelect}
                  style={styles.fileInput}
                  id="vendor-logo-upload"
                />
                <label htmlFor="vendor-logo-upload" style={styles.fileLabel}>
                  🔄 החלף
                </label>
                {logoFile && (
                  <button
                    onClick={handleLogoUpload}
                    disabled={uploadingLogo}
                    style={{
                      ...styles.uploadButton,
                      opacity: uploadingLogo ? 0.6 : 1,
                      cursor: uploadingLogo ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {uploadingLogo ? 'מעלה...' : 'העלה'}
                  </button>
                )}
                <button
                  onClick={handleDeleteLogo}
                  style={{
                    ...styles.deleteButton,
                    backgroundColor: '#f44336',
                    color: 'white',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: 'bold'
                  }}
                >
                  🗑️ מחק
                </button>
              </div>
            </div>
          ) : (
            <div style={styles.uploadContainer}>
              <input
                ref={logoFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoFileSelect}
                style={styles.fileInput}
                id="vendor-logo-upload"
              />
              <label htmlFor="vendor-logo-upload" style={styles.fileLabel}>
                📷 בחר לוגו
              </label>
              {logoFile && (
                <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '14px', color: '#666' }}>{logoFile.name}</span>
                  <button
                    onClick={handleLogoUpload}
                    disabled={uploadingLogo}
                    style={{
                      ...styles.uploadButton,
                      opacity: uploadingLogo ? 0.6 : 1,
                      cursor: uploadingLogo ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {uploadingLogo ? 'מעלה...' : 'העלה לוגו'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div style={styles.actions}>
          <Link 
            href={`/live/${eventId}`}
            style={styles.primaryButton}
          >
            צפה באירוע
          </Link>
          <Link 
            href="/vendor"
            style={styles.secondaryButton}
          >
            חזור לפורטל
          </Link>
        </div>
      </div>
    </>
  );
}

// Styles
const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '20px',
    fontFamily: 'Assistant, sans-serif'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '30px',
    paddingBottom: '20px',
    borderBottom: '2px solid #eee'
  },
  title: {
    fontSize: '32px',
    fontWeight: 'bold',
    color: '#311F62',
    marginBottom: '8px',
    direction: 'rtl'
  },
  metadata: {
    fontSize: '14px',
    color: '#666',
    direction: 'rtl'
  },
  separator: {
    margin: '0 8px',
    color: '#ddd'
  },
  vendorBadge: {
    backgroundColor: '#4CAF50',
    color: 'white',
    padding: '8px 16px',
    borderRadius: '20px',
    fontSize: '14px',
    fontWeight: 'bold'
  },
  section: {
    marginBottom: '40px'
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '20px',
    direction: 'rtl'
  },
  sectionTitle: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#311F62'
  },
  badge: {
    backgroundColor: '#f5f5f5',
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#666'
  },
  emptyState: {
    textAlign: 'center',
    padding: '60px 20px',
    backgroundColor: '#f9f9f9',
    borderRadius: '12px'
  },
  emptyIcon: {
    fontSize: '64px',
    marginBottom: '16px'
  },
  emptyText: {
    fontSize: '18px',
    color: '#666',
    marginBottom: '8px',
    direction: 'rtl'
  },
  emptyHint: {
    fontSize: '14px',
    color: '#999',
    marginBottom: '24px',
    direction: 'rtl'
  },
  postsList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '20px'
  },
  postCard: {
    backgroundColor: 'white',
    borderRadius: '12px',
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    transition: 'transform 0.2s',
    cursor: 'pointer'
  },
  postImageContainer: {
    width: '100%',
    height: '200px',
    overflow: 'hidden',
    backgroundColor: '#f5f5f5',
    position: 'relative'
  },
  image: {
    width: '100%',
    height: '100%',
    objectFit: 'cover'
  },
  deleteButton: {
    position: 'absolute',
    top: '8px',
    left: '8px',
    backgroundColor: 'rgba(244, 67, 54, 0.9)',
    border: 'none',
    borderRadius: '50%',
    width: '40px',
    height: '40px',
    cursor: 'pointer',
    fontSize: '18px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
    zIndex: 10
  },
  postContent: {
    padding: '16px'
  },
  postText: {
    fontSize: '14px',
    color: '#333',
    marginBottom: '12px',
    direction: 'rtl'
  },
  postMeta: {
    fontSize: '12px',
    color: '#999',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    direction: 'rtl'
  },
  actions: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'center',
    marginTop: '40px'
  },
  primaryButton: {
    display: 'inline-block',
    padding: '12px 24px',
    backgroundColor: '#311F62',
    color: 'white',
    textDecoration: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 'bold',
    transition: 'background-color 0.2s',
    cursor: 'pointer'
  },
  secondaryButton: {
    display: 'inline-block',
    padding: '12px 24px',
    backgroundColor: '#f5f5f5',
    color: '#333',
    textDecoration: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 'bold',
    transition: 'background-color 0.2s',
    cursor: 'pointer'
  },
  errorCard: {
    backgroundColor: 'white',
    borderRadius: '16px',
    padding: '40px',
    maxWidth: '500px',
    margin: '100px auto',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    textAlign: 'center'
  },
  errorIcon: {
    fontSize: '64px',
    marginBottom: '20px'
  },
  errorTitle: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#311F62',
    marginBottom: '16px',
    direction: 'rtl'
  },
  errorText: {
    fontSize: '16px',
    color: '#666',
    marginBottom: '24px',
    direction: 'rtl'
  },
  link: {
    color: '#4CAF50',
    textDecoration: 'none',
    fontSize: '16px',
    fontWeight: 'bold'
  },
  uploadSection: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '24px',
    marginBottom: '30px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
  },
  uploadContainer: {
    marginTop: '20px'
  },
  fileInput: {
    display: 'none'
  },
  uploadButtons: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap',
    direction: 'rtl'
  },
  fileLabel: {
    display: 'inline-block',
    padding: '12px 24px',
    backgroundColor: '#4CAF50',
    color: 'white',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold',
    transition: 'background-color 0.2s',
    direction: 'rtl'
  },
  cameraButton: {
    padding: '12px 24px',
    backgroundColor: '#311F62',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold',
    transition: 'background-color 0.2s',
    direction: 'rtl'
  },
  selectedFiles: {
    marginTop: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    flexWrap: 'wrap',
    direction: 'rtl'
  },
  uploadButton: {
    padding: '12px 24px',
    backgroundColor: '#311F62',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold',
    transition: 'background-color 0.2s'
  },
  progressBar: {
    marginTop: '16px',
    width: '100%',
    height: '8px',
    backgroundColor: '#e0e0e0',
    borderRadius: '4px',
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    transition: 'width 0.3s ease'
  },
  errorBanner: {
    backgroundColor: '#ffebee',
    color: '#c62828',
    padding: '12px 16px',
    borderRadius: '8px',
    marginBottom: '16px',
    direction: 'rtl'
  },
  successBanner: {
    backgroundColor: '#e8f5e9',
    color: '#2e7d32',
    padding: '12px 16px',
    borderRadius: '8px',
    marginBottom: '16px',
    direction: 'rtl'
  },
  checkbox: {
    width: '18px',
    height: '18px',
    cursor: 'pointer',
    marginLeft: '6px'
  },
  selectAllLabel: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '14px',
    fontWeight: '500',
    color: '#666',
    cursor: 'pointer',
    userSelect: 'none'
  },
  batchDeleteButton: {
    padding: '8px 16px',
    backgroundColor: '#f44336',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold',
    transition: 'background-color 0.2s'
  },
  postCheckbox: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    width: '24px',
    height: '24px',
    cursor: 'pointer',
    zIndex: 10,
    accentColor: '#667eea'
  }
};

