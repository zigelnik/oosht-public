import { useState, useEffect } from 'react';
import type { NextPage } from 'next';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/router';
import AppLayout from '@/components/layouts/AppLayout';
import { db } from '@/lib/firebaseConfig';
import { 
  collection, 
  getDocs, 
  doc, 
  getDoc, 
  updateDoc, 
  deleteDoc,
  query,
  where,
  orderBy
} from 'firebase/firestore';

// Type definitions
interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt: any;
  events?: string[];
}

interface Event {
  id: string;
  name: string;
  date: string;
  type: string;
  location: string;
  userId: string;
  createdAt: any;
  liveFeedUrl?: string;
}

interface Post {
  id: string;
  content: string;
  guestName: string;
  guestId: string;
  eventId: string;
  createdAt: any;
  type: string;
  status: string;
}

type EntityType = 'users' | 'events' | 'posts';

const AdminPanelPage: NextPage = () => {
  const { user, role, loading } = useAuth();
  const router = useRouter();
  
  // State for managing data
  const [users, setUsers] = useState<User[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  // State for the tree view
  const [expandedUsers, setExpandedUsers] = useState<Set<string>>(new Set());
  const [expandedEvents, setExpandedEvents] = useState<Set<string>>(new Set());
  
  // State for editing
  const [editingEntity, setEditingEntity] = useState<{ type: EntityType, id: string } | null>(null);
  const [editFormData, setEditFormData] = useState<any>({});
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Search functionality
  const [userSearch, setUserSearch] = useState<string>('');
  const [eventSearch, setEventSearch] = useState<string>('');
  const [postSearch, setPostSearch] = useState<string>('');

  // Advanced search filters
  const [postTypeFilter, setPostTypeFilter] = useState<string>('all');
  const [postStatusFilter, setPostStatusFilter] = useState<string>('all');
  const [postDateFilter, setPostDateFilter] = useState<{start: string, end: string}>({
    start: '',
    end: ''
  });

  // Auth check - redirect if not admin
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
    
    // Redirect if user is not an admin
    if (!loading && user && role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, loading, role, router]);

  // Fetch all data
  useEffect(() => {
    if (loading || !user || role !== 'admin') return;
    
    const fetchAllData = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        // Fetch users
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const usersData: User[] = [];
        usersSnapshot.forEach((doc) => {
          try {
            const data = doc.data();
            usersData.push({
              id: doc.id,
              email: data.email || '',
              name: data.name || '',
              role: data.role || '',
              createdAt: data.createdAt,
              events: data.events || []
            });
          } catch (err) {
            console.warn(`Error processing user document ${doc.id}:`, err);
          }
        });
        setUsers(usersData);
        
        // Fetch events
        const eventsSnapshot = await getDocs(collection(db, 'events'));
        const eventsData: Event[] = [];
        eventsSnapshot.forEach((doc) => {
          try {
            const data = doc.data();
            eventsData.push({
              id: doc.id,
              name: data.name || 'Unnamed Event',
              date: data.date || '',
              type: data.type || '',
              location: data.location || '',
              userId: data.userId || '',
              createdAt: data.createdAt,
              liveFeedUrl: data.liveFeedUrl
            });
          } catch (err) {
            console.warn(`Error processing event document ${doc.id}:`, err);
          }
        });
        setEvents(eventsData);
        
        // Fetch posts
        const postsSnapshot = await getDocs(collection(db, 'posts'));
        const postsData: Post[] = [];
        postsSnapshot.forEach((doc) => {
          try {
            const data = doc.data();
            postsData.push({
              id: doc.id,
              content: data.content || '',
              guestName: data.guestName || 'Anonymous',
              guestId: data.guestId || '',
              eventId: data.eventId || '',
              createdAt: data.createdAt,
              type: data.type || 'text',
              status: data.status || 'approved'
            });
          } catch (err) {
            console.warn(`Error processing post document ${doc.id}:`, err);
          }
        });
        setPosts(postsData);
        
      } catch (err: any) {
        console.error("Error fetching data:", err);
        setError("Failed to load data: " + err.message);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchAllData();
  }, [user, loading, role]);

  // Toggle expansion of a user node
  const toggleUserExpand = (userId: string) => {
    setExpandedUsers((prev) => {
      const newExpanded = new Set(prev);
      if (newExpanded.has(userId)) {
        newExpanded.delete(userId);
      } else {
        newExpanded.add(userId);
      }
      return newExpanded;
    });
  };

  // Toggle expansion of an event node
  const toggleEventExpand = (eventId: string) => {
    setExpandedEvents((prev) => {
      const newExpanded = new Set(prev);
      if (newExpanded.has(eventId)) {
        newExpanded.delete(eventId);
      } else {
        newExpanded.add(eventId);
      }
      return newExpanded;
    });
  };

  // Handle edit button click
  const handleEdit = async (type: EntityType, id: string) => {
    if (!id) {
      setError("Invalid ID provided");
      return;
    }
    
    // Check if user is admin - don't allow editing
    if (type === 'users') {
      const userToEdit = users.find(u => u.id === id);
      if (userToEdit && userToEdit.role === 'admin') {
        setError("Admin users cannot be edited");
        return;
      }
    }
    
    setIsEditing(true);
    setEditingEntity({ type, id });
    
    try {
      const docRef = doc(db, type, id);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        setEditFormData({ id, ...data });
      } else {
        throw new Error("Document not found");
      }
    } catch (err: any) {
      console.error("Error fetching document:", err);
      setError("Failed to load document: " + err.message);
      // Reset editing state on error
      setIsEditing(false);
      setEditingEntity(null);
    }
  };

  // Handle form input changes
  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEditFormData((prev: any) => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntity) return;
    
    setIsSaving(true);
    
    try {
      const { type, id } = editingEntity;
      const docRef = doc(db, type, id);
      
      // Remove id from the data to be saved
      const { id: _, ...dataToSave } = editFormData;
      
      await updateDoc(docRef, dataToSave);
      
      // Update local state
      if (type === 'users') {
        setUsers(prev => prev.map(item => item.id === id ? { ...item, ...dataToSave } : item));
      } else if (type === 'events') {
        setEvents(prev => prev.map(item => item.id === id ? { ...item, ...dataToSave } : item));
      } else if (type === 'posts') {
        setPosts(prev => prev.map(item => item.id === id ? { ...item, ...dataToSave } : item));
      }
      
      // Close the edit form
      setIsEditing(false);
      setEditingEntity(null);
      setEditFormData({});
      
    } catch (err: any) {
      console.error("Error updating document:", err);
      setError("Failed to update document: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Handle delete button click
  const handleDelete = async (type: EntityType, id: string) => {
    if (!id) {
      setError("Invalid ID provided");
      return;
    }
    
    // Check if user is admin - don't allow deletion
    if (type === 'users') {
      const userToDelete = users.find(u => u.id === id);
      if (userToDelete && userToDelete.role === 'admin') {
        setError("Admin users cannot be deleted");
        return;
      }
    }
    
    if (!window.confirm(`Are you sure you want to delete this ${type.slice(0, -1)}?`)) {
      return;
    }
    
    setIsDeleting(true);
    
    try {
      await deleteDoc(doc(db, type, id));
      
      // Update local state
      if (type === 'users') {
        setUsers(prev => prev.filter(item => item.id !== id));
      } else if (type === 'events') {
        setEvents(prev => prev.filter(item => item.id !== id));
      } else if (type === 'posts') {
        setPosts(prev => prev.filter(item => item.id !== id));
      }
      
    } catch (err: any) {
      console.error("Error deleting document:", err);
      setError("Failed to delete document: " + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  // Cancel editing
  const handleCancel = () => {
    setIsEditing(false);
    setEditingEntity(null);
    setEditFormData({});
  };

  // Helper to format timestamp
  const formatTimestamp = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    try {
      // For Firestore timestamps
      if (timestamp && timestamp.toDate) {
        return new Date(timestamp.toDate()).toLocaleString();
      }
      
      // For regular timestamps
      if (timestamp instanceof Date || (typeof timestamp === 'string' || typeof timestamp === 'number')) {
        return new Date(timestamp).toLocaleString();
      }
      
      return 'N/A';
    } catch (e) {
      return 'Invalid date';
    }
  };

  // Get user by ID (for displaying user info in event nodes)
  const getUserById = (userId: string) => {
    if (!userId) return null;
    return users.find(u => u.id === userId) || null;
  };

  // Get event by ID (for displaying event info in post nodes)
  const getEventById = (eventId: string) => {
    if (!eventId) return null;
    return events.find(e => e.id === eventId) || null;
  };

  // Filter posts by event ID
  const getPostsByEventId = (eventId: string) => {
    if (!eventId) return [];
    return posts.filter(post => post.eventId === eventId);
  };

  // Filter events by user ID
  const getEventsByUserId = (userId: string) => {
    if (!userId) return [];
    return events.filter(event => event.userId === userId);
  };

  // Filter functions for search
  const filteredUsers = userSearch 
    ? users.filter(user => 
        user.name?.toLowerCase().includes(userSearch.toLowerCase()) || 
        user.email.toLowerCase().includes(userSearch.toLowerCase()) ||
        user.role?.toLowerCase().includes(userSearch.toLowerCase())
      )
    : users;

  const filteredEvents = eventSearch
    ? events.filter(event => 
        event.name.toLowerCase().includes(eventSearch.toLowerCase()) ||
        event.type.toLowerCase().includes(eventSearch.toLowerCase()) ||
        event.location.toLowerCase().includes(eventSearch.toLowerCase())
      )
    : events;

  // Advanced filtering for posts
  const filteredPosts = posts.filter(post => {
    // Text search filter
    const matchesText = !postSearch || 
      post.content.toLowerCase().includes(postSearch.toLowerCase()) ||
      post.guestName.toLowerCase().includes(postSearch.toLowerCase()) ||
      post.status.toLowerCase().includes(postSearch.toLowerCase());
    
    // Type filter
    const matchesType = postTypeFilter === 'all' || post.type === postTypeFilter;
    
    // Status filter
    const matchesStatus = postStatusFilter === 'all' || post.status === postStatusFilter;
    
    // Date filter
    let matchesDate = true;
    if (postDateFilter.start || postDateFilter.end) {
      const postDate = post.createdAt ? 
        (post.createdAt.toDate ? post.createdAt.toDate() : new Date(post.createdAt)) : 
        null;
      
      if (postDate) {
        if (postDateFilter.start) {
          const startDate = new Date(postDateFilter.start);
          matchesDate = matchesDate && postDate >= startDate;
        }
        
        if (postDateFilter.end) {
          const endDate = new Date(postDateFilter.end);
          endDate.setHours(23, 59, 59, 999); // Set to end of day
          matchesDate = matchesDate && postDate <= endDate;
        }
      }
    }
    
    return matchesText && matchesType && matchesStatus && matchesDate;
  });

  // Styles
  const containerStyle: React.CSSProperties = {
    padding: '20px',
    maxWidth: '1200px',
    margin: '0 auto'
  };

  const treeContainerStyle: React.CSSProperties = {
    marginTop: '20px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    overflow: 'auto',
    maxHeight: '800px'
  };

  const treeNodeStyle: React.CSSProperties = {
    padding: '8px 12px',
    borderBottom: '1px solid #eee',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  };

  const levelStyle = (level: number): React.CSSProperties => ({
    paddingLeft: `${level * 20}px`,
    borderLeft: level > 0 ? '1px dashed #ccc' : 'none',
    margin: '0',
    padding: '8px 8px 8px 20px',
  });

  const expandIconStyle: React.CSSProperties = {
    marginRight: '8px',
    display: 'inline-block',
    width: '20px',
    height: '20px',
    textAlign: 'center',
    lineHeight: '20px',
    fontSize: '16px'
  };

  const buttonStyle: React.CSSProperties = {
    padding: '4px 8px',
    margin: '0 4px',
    borderRadius: '4px',
    cursor: 'pointer',
    border: 'none',
    fontSize: '12px'
  };

  const editButtonStyle: React.CSSProperties = {
    ...buttonStyle,
    backgroundColor: '#4CAF50',
    color: 'white'
  };

  const deleteButtonStyle: React.CSSProperties = {
    ...buttonStyle,
    backgroundColor: '#f44336',
    color: 'white'
  };

  const modalStyle: React.CSSProperties = {
    display: isEditing ? 'block' : 'none',
    position: 'fixed',
    top: '0',
    left: '0',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 1000
  };

  const modalContentStyle: React.CSSProperties = {
    backgroundColor: 'white',
    margin: '10% auto',
    padding: '20px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    width: '80%',
    maxWidth: '600px'
  };

  const formGroupStyle: React.CSSProperties = {
    marginBottom: '15px'
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '8px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    boxSizing: 'border-box'
  };

  // Additional styles for search
  const searchContainerStyle: React.CSSProperties = {
    margin: '10px 0',
    padding: '10px',
    backgroundColor: '#f5f5f5',
    borderRadius: '4px'
  };

  const searchInputStyle: React.CSSProperties = {
    ...inputStyle,
    width: '100%',
    padding: '8px 12px',
    fontSize: '14px'
  };

  // Don't render if not authorized or still loading
  if (loading || !user || role !== 'admin') {
    return (
      <AppLayout>
        <div style={containerStyle}>
          {loading ? (
            <div>Loading...</div>
          ) : (
            <div>You do not have permission to access this page.</div>
          )}
        </div>
      </AppLayout>
    );
  }

  // Render edit modal based on entity type
  const renderEditForm = () => {
    if (!editingEntity) return null;
    
    const { type, id } = editingEntity;
    
    if (type === 'users') {
      return (
        <form onSubmit={handleSubmit}>
          <h2>Edit User</h2>
          
          <div style={formGroupStyle}>
            <label htmlFor="name">Name</label>
            <input
              type="text"
              id="name"
              name="name"
              value={editFormData.name || ''}
              onChange={handleFormChange}
              style={inputStyle}
            />
          </div>
          
          <div style={formGroupStyle}>
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={editFormData.email || ''}
              onChange={handleFormChange}
              style={inputStyle}
              readOnly
            />
          </div>
          
          <div style={formGroupStyle}>
            <label htmlFor="role">Role</label>
            <select
              id="role"
              name="role"
              value={editFormData.role || ''}
              onChange={handleFormChange}
              style={inputStyle}
            >
              <option value="eventManager">Event Manager</option>
              <option value="admin">Admin</option>
              <option value="user">User</option>
            </select>
          </div>
          
          <div style={{ marginTop: '20px' }}>
            <button 
              type="submit" 
              disabled={isSaving}
              style={editButtonStyle}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
            <button 
              type="button" 
              onClick={handleCancel}
              style={buttonStyle}
            >
              Cancel
            </button>
          </div>
        </form>
      );
    }
    
    if (type === 'events') {
      return (
        <form onSubmit={handleSubmit}>
          <h2>Edit Event</h2>
          
          <div style={formGroupStyle}>
            <label htmlFor="name">Event Name</label>
            <input
              type="text"
              id="name"
              name="name"
              value={editFormData.name || ''}
              onChange={handleFormChange}
              style={inputStyle}
            />
          </div>
          
          <div style={formGroupStyle}>
            <label htmlFor="date">Date</label>
            <input
              type="date"
              id="date"
              name="date"
              value={editFormData.date || ''}
              onChange={handleFormChange}
              style={inputStyle}
            />
          </div>
          
          <div style={formGroupStyle}>
            <label htmlFor="type">Type</label>
            <select
              id="type"
              name="type"
              value={editFormData.type || ''}
              onChange={handleFormChange}
              style={inputStyle}
            >
              <option value="Wedding">Wedding</option>
              <option value="Birthday">Birthday</option>
              <option value="Conference">Conference</option>
              <option value="Corporate">Corporate</option>
              <option value="Party">Party</option>
              <option value="Other">Other</option>
            </select>
          </div>
          
          <div style={formGroupStyle}>
            <label htmlFor="location">Location</label>
            <input
              type="text"
              id="location"
              name="location"
              value={editFormData.location || ''}
              onChange={handleFormChange}
              style={inputStyle}
            />
          </div>
          
          <div style={formGroupStyle}>
            <label htmlFor="liveFeedUrl">Live Feed URL</label>
            <input
              type="text"
              id="liveFeedUrl"
              name="liveFeedUrl"
              value={editFormData.liveFeedUrl || ''}
              onChange={handleFormChange}
              style={inputStyle}
            />
          </div>
          
          <div style={{ marginTop: '20px' }}>
            <button 
              type="submit" 
              disabled={isSaving}
              style={editButtonStyle}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
            <button 
              type="button" 
              onClick={handleCancel}
              style={buttonStyle}
            >
              Cancel
            </button>
          </div>
        </form>
      );
    }
    
    if (type === 'posts') {
      return (
        <form onSubmit={handleSubmit}>
          <h2>Edit Post</h2>
          
          <div style={formGroupStyle}>
            <label htmlFor="content">Content</label>
            <textarea
              id="content"
              name="content"
              value={editFormData.content || ''}
              onChange={handleFormChange}
              style={{ ...inputStyle, minHeight: '100px' }}
            />
          </div>
          
          <div style={formGroupStyle}>
            <label htmlFor="guestName">Guest Name</label>
            <input
              type="text"
              id="guestName"
              name="guestName"
              value={editFormData.guestName || ''}
              onChange={handleFormChange}
              style={inputStyle}
            />
          </div>
          
          <div style={formGroupStyle}>
            <label htmlFor="status">Status</label>
            <select
              id="status"
              name="status"
              value={editFormData.status || 'approved'}
              onChange={handleFormChange}
              style={inputStyle}
            >
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          
          <div style={{ marginTop: '20px' }}>
            <button 
              type="submit" 
              disabled={isSaving}
              style={editButtonStyle}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
            <button 
              type="button" 
              onClick={handleCancel}
              style={buttonStyle}
            >
              Cancel
            </button>
          </div>
        </form>
      );
    }
    
    return null;
  };

  return (
    <AppLayout>
      <div style={containerStyle}>
        <h1>Admin Panel</h1>
        
        {error && (
          <div style={{ color: 'red', marginBottom: '20px', padding: '10px', backgroundColor: '#ffe6e6', borderRadius: '4px' }}>
            {error}
          </div>
        )}
        
        {isLoading ? (
          <div>Loading data...</div>
        ) : (
          <div style={treeContainerStyle}>
            <h2 style={{ padding: '10px 15px', borderBottom: '1px solid #ddd', margin: 0 }}>Users</h2>
            
            {/* Users search */}
            <div style={searchContainerStyle}>
              <input
                type="text"
                placeholder="Search users by name, email or role..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                style={searchInputStyle}
              />
            </div>
            
            {filteredUsers.map(user => (
              <div key={user.id}>
                <div 
                  style={treeNodeStyle}
                  onClick={() => toggleUserExpand(user.id)}
                >
                  <div>
                    <span style={expandIconStyle}>
                      {expandedUsers.has(user.id) ? '▼' : '►'}
                    </span>
                    <strong>{user.name || 'No Name'}</strong> ({user.email}) - {user.role || 'No Role'}
                    {user.role === 'admin' && <span style={{color: 'red', marginLeft: '10px'}}>(Admin - Protected)</span>}
                  </div>
                  <div>
                    <button 
                      style={{
                        ...editButtonStyle,
                        ...(user.role === 'admin' ? {opacity: 0.5, cursor: 'not-allowed'} : {})
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEdit('users', user.id);
                      }}
                      disabled={user.role === 'admin'}
                    >
                      Edit
                    </button>
                    <button 
                      style={{
                        ...deleteButtonStyle,
                        ...(user.role === 'admin' ? {opacity: 0.5, cursor: 'not-allowed'} : {})
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete('users', user.id);
                      }}
                      disabled={isDeleting || user.role === 'admin'}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                
                {expandedUsers.has(user.id) && (
                  <div>
                    <div style={levelStyle(1)}>
                      <strong>ID:</strong> {user.id}
                    </div>
                    <div style={levelStyle(1)}>
                      <strong>Role:</strong> {user.role || 'N/A'}
                    </div>
                    <div style={levelStyle(1)}>
                      <strong>Created At:</strong> {formatTimestamp(user.createdAt)}
                    </div>
                    
                    <div style={{ ...levelStyle(1), fontWeight: 'bold' }}>
                      User's Events:
                    </div>
                    
                    {getEventsByUserId(user.id).length === 0 ? (
                      <div style={levelStyle(2)}>No events found</div>
                    ) : (
                      getEventsByUserId(user.id).map(event => event && (
                        <div key={event.id}>
                          <div 
                            style={{ ...levelStyle(2), cursor: 'pointer' }}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleEventExpand(event.id);
                            }}
                          >
                            <span style={expandIconStyle}>
                              {expandedEvents.has(event.id) ? '▼' : '►'}
                            </span>
                            <strong>{event.name}</strong> ({new Date(event.date).toLocaleDateString()})
                            <div style={{ float: 'right' }}>
                              <button 
                                style={editButtonStyle}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEdit('events', event.id);
                                }}
                              >
                                Edit
                              </button>
                              <button 
                                style={deleteButtonStyle}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDelete('events', event.id);
                                }}
                                disabled={isDeleting}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                          
                          {expandedEvents.has(event.id) && (
                            <div>
                              <div style={levelStyle(3)}>
                                <strong>ID:</strong> {event.id}
                              </div>
                              <div style={levelStyle(3)}>
                                <strong>Type:</strong> {event.type}
                              </div>
                              <div style={levelStyle(3)}>
                                <strong>Location:</strong> {event.location}
                              </div>
                              <div style={levelStyle(3)}>
                                <strong>Created At:</strong> {formatTimestamp(event.createdAt)}
                              </div>
                              <div style={levelStyle(3)}>
                                <strong>Live Feed URL:</strong> {event.liveFeedUrl || 'N/A'}
                              </div>
                              
                              <div style={{ ...levelStyle(3), fontWeight: 'bold' }}>
                                Event Posts:
                              </div>
                              
                              {getPostsByEventId(event.id).length === 0 ? (
                                <div style={levelStyle(4)}>No posts found</div>
                              ) : (
                                getPostsByEventId(event.id).map(post => post && (
                                  <div key={post.id} style={levelStyle(4)}>
                                    <div>
                                      <strong>{post.guestName}:</strong> {post.content.length > 50 ? post.content.substring(0, 50) + '...' : post.content}
                                      <div style={{ float: 'right' }}>
                                        <button 
                                          style={editButtonStyle}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleEdit('posts', post.id);
                                          }}
                                        >
                                          Edit
                                        </button>
                                        <button 
                                          style={deleteButtonStyle}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleDelete('posts', post.id);
                                          }}
                                          disabled={isDeleting}
                                        >
                                          Delete
                                        </button>
                                      </div>
                                    </div>
                                    <div><strong>Status:</strong> {post.status}</div>
                                    <div><strong>Created:</strong> {formatTimestamp(post.createdAt)}</div>
                                  </div>
                                ))
                              )}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ))}
            
            <h2 style={{ padding: '10px 15px', borderBottom: '1px solid #ddd', borderTop: '1px solid #ddd', margin: 0 }}>All Events</h2>
            
            {/* Events search */}
            <div style={searchContainerStyle}>
              <input
                type="text"
                placeholder="Search events by name, type or location..."
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                style={searchInputStyle}
              />
            </div>
            
            {filteredEvents.map(event => (
              <div key={event.id}>
                <div 
                  style={treeNodeStyle}
                  onClick={() => toggleEventExpand(event.id)}
                >
                  <div>
                    <span style={expandIconStyle}>
                      {expandedEvents.has(event.id) ? '▼' : '►'}
                    </span>
                    <strong>{event.name}</strong> ({new Date(event.date).toLocaleDateString()})
                    {' - Owner: '}{getUserById(event.userId)?.name || 'Unknown'}
                  </div>
                  <div>
                    <button 
                      style={editButtonStyle}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEdit('events', event.id);
                      }}
                    >
                      Edit
                    </button>
                    <button 
                      style={deleteButtonStyle}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete('events', event.id);
                      }}
                      disabled={isDeleting}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                
                {expandedEvents.has(event.id) && (
                  <div>
                    <div style={levelStyle(1)}>
                      <strong>ID:</strong> {event.id}
                    </div>
                    <div style={levelStyle(1)}>
                      <strong>Type:</strong> {event.type}
                    </div>
                    <div style={levelStyle(1)}>
                      <strong>Location:</strong> {event.location}
                    </div>
                    <div style={levelStyle(1)}>
                      <strong>User ID:</strong> {event.userId}
                    </div>
                    <div style={levelStyle(1)}>
                      <strong>Created At:</strong> {formatTimestamp(event.createdAt)}
                    </div>
                    <div style={levelStyle(1)}>
                      <strong>Live Feed URL:</strong> {event.liveFeedUrl || 'N/A'}
                    </div>
                    
                    <div style={{ ...levelStyle(1), fontWeight: 'bold' }}>
                      Event Posts:
                    </div>
                    
                    {getPostsByEventId(event.id).length === 0 ? (
                      <div style={levelStyle(2)}>No posts found</div>
                    ) : (
                      getPostsByEventId(event.id).map(post => post && (
                        <div key={post.id} style={levelStyle(2)}>
                          <div>
                            <strong>{post.guestName}:</strong> {post.content.length > 50 ? post.content.substring(0, 50) + '...' : post.content}
                            <div style={{ float: 'right' }}>
                              <button 
                                style={editButtonStyle}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEdit('posts', post.id);
                                }}
                              >
                                Edit
                              </button>
                              <button 
                                style={deleteButtonStyle}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDelete('posts', post.id);
                                }}
                                disabled={isDeleting}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                          <div><strong>Status:</strong> {post.status}</div>
                          <div><strong>Created:</strong> {formatTimestamp(post.createdAt)}</div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ))}
            
            <h2 style={{ padding: '10px 15px', borderBottom: '1px solid #ddd', borderTop: '1px solid #ddd', margin: 0 }}>All Posts</h2>
            
            {/* Posts search */}
            <div style={searchContainerStyle}>
              <input
                type="text"
                placeholder="Search posts by content, guest name or status..."
                value={postSearch}
                onChange={(e) => setPostSearch(e.target.value)}
                style={searchInputStyle}
              />
              
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <div style={{ flex: 1 }}>
                  <label htmlFor="postTypeFilter" style={{ display: 'block', marginBottom: '5px' }}>Post Type:</label>
                  <select
                    id="postTypeFilter"
                    value={postTypeFilter}
                    onChange={(e) => setPostTypeFilter(e.target.value)}
                    style={{ ...inputStyle, padding: '6px' }}
                  >
                    <option value="all">All Types</option>
                    <option value="text">Text</option>
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                  </select>
                </div>
                
                <div style={{ flex: 1 }}>
                  <label htmlFor="postStatusFilter" style={{ display: 'block', marginBottom: '5px' }}>Status:</label>
                  <select
                    id="postStatusFilter"
                    value={postStatusFilter}
                    onChange={(e) => setPostStatusFilter(e.target.value)}
                    style={{ ...inputStyle, padding: '6px' }}
                  >
                    <option value="all">All Statuses</option>
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>
              
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <div style={{ flex: 1 }}>
                  <label htmlFor="postDateStart" style={{ display: 'block', marginBottom: '5px' }}>From Date:</label>
                  <input
                    type="date"
                    id="postDateStart"
                    value={postDateFilter.start}
                    onChange={(e) => setPostDateFilter(prev => ({ ...prev, start: e.target.value }))}
                    style={{ ...inputStyle, padding: '6px' }}
                  />
                </div>
                
                <div style={{ flex: 1 }}>
                  <label htmlFor="postDateEnd" style={{ display: 'block', marginBottom: '5px' }}>To Date:</label>
                  <input
                    type="date"
                    id="postDateEnd"
                    value={postDateFilter.end}
                    onChange={(e) => setPostDateFilter(prev => ({ ...prev, end: e.target.value }))}
                    style={{ ...inputStyle, padding: '6px' }}
                  />
                </div>
              </div>
            </div>
            
            {/* Post results counter */}
            <div style={{ padding: '5px 15px', backgroundColor: '#f0f0f0', borderBottom: '1px solid #ddd' }}>
              Found {filteredPosts.length} posts
            </div>
            
            {filteredPosts.map(post => (
              <div key={post.id} style={treeNodeStyle}>
                <div>
                  <strong>{post.guestName}:</strong> {post.content.length > 50 ? post.content.substring(0, 50) + '...' : post.content}
                  <div><small>Event: {getEventById(post.eventId)?.name || 'Unknown'}</small></div>
                  <div>
                    <small>
                      Type: <span style={{ fontWeight: 'bold' }}>{post.type}</span> | 
                      Status: <span style={{ 
                        fontWeight: 'bold',
                        color: post.status === 'approved' ? 'green' : 
                              post.status === 'rejected' ? 'red' : 'orange'
                      }}>
                        {post.status}
                      </span> | 
                      Created: {formatTimestamp(post.createdAt)}
                    </small>
                  </div>
                </div>
                <div>
                  <button 
                    style={editButtonStyle}
                    onClick={() => handleEdit('posts', post.id)}
                  >
                    Edit
                  </button>
                  <button 
                    style={deleteButtonStyle}
                    onClick={() => handleDelete('posts', post.id)}
                    disabled={isDeleting}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        
        {/* Edit Modal */}
        <div style={modalStyle}>
          <div style={modalContentStyle}>
            {renderEditForm()}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default AdminPanelPage;