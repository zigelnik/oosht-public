import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';

interface PendingPost {
  id: string;
  eventId: string;
  type: string;
  imageUrl?: string;
  content: string;
  guestName: string;
  uploaderId?: string;
  uploaderType?: string;
  status: string;
  createdAt: any;
}

interface ModerationTabProps {
  eventId: string;
}

export default function ModerationTab({ eventId }: ModerationTabProps) {
  const { user } = useAuth();
  const [pendingPosts, setPendingPosts] = useState<PendingPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    if (user?.uid) {
      loadPendingPosts();
    }
  }, [eventId, user?.uid]);

  const loadPendingPosts = async () => {
    if (!user?.uid) {
      setError('User not authenticated');
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/posts/pending?eventId=${eventId}&userId=${user.uid}`);
      if (!response.ok) {
        throw new Error('Failed to load pending posts');
      }
      const data = await response.json();
      setPendingPosts(data.posts || []);
    } catch (err: any) {
      console.error('Error loading pending posts:', err);
      setError(err.message || 'Failed to load pending posts');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (postId: string) => {
    if (!user?.uid) return;
    
    setProcessing(postId);
    try {
      const response = await fetch('/api/posts/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId,
          status: 'approved',
          userId: user.uid
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to approve post');
      }

      // Reload pending posts
      await loadPendingPosts();
    } catch (err: any) {
      console.error('Error approving post:', err);
      alert(err.message || 'Failed to approve post');
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (postId: string) => {
    if (!user?.uid) return;
    if (!confirm('Are you sure you want to reject this post?')) return;
    
    setProcessing(postId);
    try {
      const response = await fetch('/api/posts/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId,
          status: 'rejected',
          userId: user.uid
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to reject post');
      }

      // Reload pending posts
      await loadPendingPosts();
    } catch (err: any) {
      console.error('Error rejecting post:', err);
      alert(err.message || 'Failed to reject post');
    } finally {
      setProcessing(null);
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    try {
      const date = timestamp._seconds 
        ? new Date(timestamp._seconds * 1000)
        : new Date(timestamp);
      return date.toLocaleString('he-IL');
    } catch {
      return '';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-600">טוען...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded" dir="rtl">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-gray-800" dir="rtl">
          פוסטים ממתינים לאישור
        </h3>
        <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
          {pendingPosts.length} ממתינים
        </span>
      </div>

      {pendingPosts.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <p className="text-gray-600" dir="rtl">אין פוסטים ממתינים לאישור</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pendingPosts.map((post) => (
            <div
              key={post.id}
              className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm"
            >
              {post.type === 'image' && post.imageUrl && (
                <div className="aspect-square bg-gray-100">
                  <img
                    src={post.imageUrl}
                    alt="Post"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              
              <div className="p-4">
                {post.content && (
                  <p className="text-gray-800 mb-2" dir="rtl">{post.content}</p>
                )}
                
                <div className="text-sm text-gray-600 mb-2" dir="rtl">
                  <div>👤 {post.guestName}</div>
                  <div>📅 {formatDate(post.createdAt)}</div>
                  {post.uploaderType && (
                    <div>
                      {post.uploaderType === 'vendor' ? '🏢 ספק' : '👥 אורח'}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => handleApprove(post.id)}
                    disabled={processing === post.id}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    {processing === post.id ? '...' : '✓ אשר'}
                  </button>
                  <button
                    onClick={() => handleReject(post.id)}
                    disabled={processing === post.id}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    {processing === post.id ? '...' : '✗ דחה'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


