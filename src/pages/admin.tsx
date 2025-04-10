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
  // query, // Potentially needed later for server-side filtering
  // where,
  // orderBy
} from 'firebase/firestore';

// Import admin components using the barrel file
import { 
  EditModal, 
  TreeNode, 
  PostItem, 
  AdminSearchFilters 
} from '@/components/admin';

// Type definitions (keep here or move to a types file)
// Add export to EntityType
export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt: any;
  events?: string[];
}

export interface Event {
  id: string;
  name: string;
  date: string;
  type: string;
  location: string;
  userId: string;
  createdAt: any;
  liveFeedUrl?: string;
}

export interface Post {
  id: string;
  content: string;
  guestName: string;
  guestId: string;
  eventId: string;
  createdAt: any;
  type: string;
  status: string;
}

export type EntityType = 'users' | 'events' | 'posts';

const AdminPanelPage: NextPage = () => {
  const { user: authUser, role, loading: authLoading } = useAuth(); // Renamed user to authUser
  const router = useRouter();

  // State for managing data
  const [users, setUsers] = useState<User[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // State for the tree view
  const [expandedUsers, setExpandedUsers] = useState<Set<string>>(new Set());
  const [expandedEvents, setExpandedEvents] = useState<Set<string>>(new Set()); // Used for both user events and top-level events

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

  // Advanced post search filters
  const [postTypeFilter, setPostTypeFilter] = useState<string>('all');
  const [postStatusFilter, setPostStatusFilter] = useState<string>('all');
  const [postDateFilter, setPostDateFilter] = useState<{ start: string, end: string }>({
    start: '',
    end: ''
  });

  // State for collapsing sections
  const [isUsersCollapsed, setIsUsersCollapsed] = useState(false);
  const [isEventsCollapsed, setIsEventsCollapsed] = useState(false);
  const [isPostsCollapsed, setIsPostsCollapsed] = useState(false);

  // State for batch operations on posts
  const [selectedPosts, setSelectedPosts] = useState<Set<string>>(new Set());
  const [isBatchDeleting, setIsBatchDeleting] = useState<boolean>(false);

  // Auth check - redirect if not admin
  useEffect(() => {
    if (!authLoading && !authUser) {
      router.push('/login');
    }

    // Redirect if user is not an admin
    if (!authLoading && authUser && role !== 'admin') {
      router.push('/dashboard');
    }
  }, [authUser, authLoading, role, router]);

  // Fetch all data
  useEffect(() => {
    if (authLoading || !authUser || role !== 'admin') return;

    const fetchAllData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Fetch users
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const usersData: User[] = usersSnapshot.docs.map(doc => {
           const data = doc.data();
           return {
                id: doc.id,
                email: data.email || '',
                name: data.name || '',
                role: data.role || '',
                createdAt: data.createdAt,
                events: data.events || []
            } as User; // Added type assertion
        }).filter(Boolean); // Filter out potential errors if try/catch were added per-doc
        setUsers(usersData);

        // Fetch events
        const eventsSnapshot = await getDocs(collection(db, 'events'));
        const eventsData: Event[] = eventsSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                name: data.name || 'Unnamed Event',
                date: data.date || '',
                type: data.type || '',
                location: data.location || '',
                userId: data.userId || '',
                createdAt: data.createdAt,
                liveFeedUrl: data.liveFeedUrl
            } as Event;
        }).filter(Boolean);
        setEvents(eventsData);

        // Fetch posts
        const postsSnapshot = await getDocs(collection(db, 'posts'));
        const postsData: Post[] = postsSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                content: data.content || '',
                guestName: data.guestName || 'Anonymous',
                guestId: data.guestId || '',
                eventId: data.eventId || '',
                createdAt: data.createdAt,
                type: data.type || 'text',
                status: data.status || 'approved'
            } as Post;
        }).filter(Boolean);
        setPosts(postsData);

      } catch (err: any) {
        console.error("Error fetching data:", err);
        setError("Failed to load data: " + err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllData();
  }, [authUser, authLoading, role]);

  // Toggle expansion of a user/event node
  const toggleNodeExpand = (id: string, type: 'users' | 'events') => {
    const stateSetter = type === 'users' ? setExpandedUsers : setExpandedEvents;
    stateSetter((prev) => {
      const newExpanded = new Set(prev);
      if (newExpanded.has(id)) {
        newExpanded.delete(id);
      } else {
        newExpanded.add(id);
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

    // Check if user is admin - don't allow editing (UI already disables button, but check anyway)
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
        setEditFormData({ id, ...data }); // Include id for reference, it will be removed before saving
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

  // Handle form input changes (passed to EditModal)
  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEditFormData((prev: any) => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle form submission (passed to EditModal)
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

      // Update local state optimistically
      if (type === 'users') {
        setUsers(prev => prev.map(item => item.id === id ? { ...item, ...dataToSave } : item));
      } else if (type === 'events') {
        setEvents(prev => prev.map(item => item.id === id ? { ...item, ...dataToSave } : item));
      } else if (type === 'posts') {
        setPosts(prev => prev.map(item => item.id === id ? { ...item, ...dataToSave } : item));
      }

      // Close the edit form
      handleCancel(); // Use handleCancel to reset state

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

    // Check if user is admin - don't allow deletion (UI already disables button, but check anyway)
    if (type === 'users') {
      const userToDelete = users.find(u => u.id === id);
      if (userToDelete && userToDelete.role === 'admin') {
        setError("Admin users cannot be deleted");
        return;
      }
    }

    if (!window.confirm(`Are you sure you want to delete this ${type.slice(0, -1)}? This action cannot be undone.`)) {
      return;
    }

    setIsDeleting(true);
    setError(null);

    try {
      if (type === 'events') {
        // For events, we need to delete all associated posts first
        const eventId = id;
        const eventToDelete = events.find(e => e.id === eventId);
        const userId = eventToDelete?.userId;
        
        const postsToDelete = posts.filter(post => post.eventId === eventId);
        
        if (postsToDelete.length > 0) {
          // Let the user know posts will also be deleted
          const confirmPosts = window.confirm(
            `This event has ${postsToDelete.length} associated posts that will also be deleted. Continue?`
          );
          
          if (!confirmPosts) {
            setIsDeleting(false);
            return;
          }

          // Delete all posts associated with this event from Firestore
          const deletionPromises = postsToDelete.map(post => 
            deleteDoc(doc(db, 'posts', post.id))
          );
          
          await Promise.all(deletionPromises);
          console.log(`Deleted ${postsToDelete.length} posts associated with event ${eventId}`);
          
          // Update local posts state to remove the deleted posts
          setPosts(prev => prev.filter(post => post.eventId !== eventId));
        }
        
        // Now delete the event itself
        await deleteDoc(doc(db, 'events', eventId));
        
        // Update local events state
        setEvents(prev => prev.filter(event => event.id !== eventId));
        
        // Update the user's events array to remove this event
        if (userId) {
          const userRef = doc(db, 'users', userId);
          const userDoc = await getDoc(userRef);
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            if (userData.events && Array.isArray(userData.events)) {
              // Remove the event ID from the user's events array
              const updatedEvents = userData.events.filter((eventId: string) => eventId !== id);
              await updateDoc(userRef, { events: updatedEvents });
              
              // Update local users state
              setUsers(prev => prev.map(user => {
                if (user.id === userId) {
                  return {
                    ...user,
                    events: user.events?.filter(eventId => eventId !== id) || []
                  };
                }
                return user;
              }));
            }
          }
        }
        
      } else if (type === 'users') {
        // For users, consider what should happen to their events
        // This is a policy decision: should user's events be deleted, reassigned, or orphaned?
        // For now, just delete the user
        await deleteDoc(doc(db, 'users', id));
        setUsers(prev => prev.filter(item => item.id !== id));
        
      } else if (type === 'posts') {
        // Simple post deletion
        await deleteDoc(doc(db, 'posts', id));
        setPosts(prev => prev.filter(item => item.id !== id));
      }

    } catch (err: any) {
      console.error("Error deleting document:", err);
      setError(`Failed to delete ${type.slice(0, -1)}: ${err.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  // Cancel editing (passed to EditModal)
  const handleCancel = () => {
    setIsEditing(false);
    setEditingEntity(null);
    setEditFormData({});
  };

  // Helper to format timestamp
  const formatTimestamp = (timestamp: any): string => {
    if (!timestamp) return 'N/A';
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      if (isNaN(date.getTime())) {
        return 'Invalid Date';
      }
      return date.toLocaleString();
    } catch (e) {
      console.warn("Error formatting timestamp:", timestamp, e);
      return 'Error';
    }
  };


  // --- Data Access/Filtering Helpers ---

  const getUserById = (userId: string): User | null => {
    if (!userId) return null;
    return users.find(u => u.id === userId) || null;
  };

  const getEventById = (eventId: string): Event | null => {
    if (!eventId) return null;
    return events.find(e => e.id === eventId) || null;
  };

  const getPostsByEventId = (eventId: string): Post[] => {
    if (!eventId) return [];
    return posts.filter(post => post.eventId === eventId);
  };

  const getEventsByUserId = (userId: string): Event[] => {
    if (!userId) return [];
    // Use the events array directly, no need to check user.events field which might be outdated
    return events.filter(event => event.userId === userId);
  };

  // Filter functions for search
  const filteredUsers = userSearch
    ? users.filter(user =>
        (user.name || '').toLowerCase().includes(userSearch.toLowerCase()) ||
        user.email.toLowerCase().includes(userSearch.toLowerCase()) ||
        (user.role || '').toLowerCase().includes(userSearch.toLowerCase())
      )
    : users;

  const filteredEvents = eventSearch
    ? events.filter(event =>
        (event.name || '').toLowerCase().includes(eventSearch.toLowerCase()) ||
        (event.type || '').toLowerCase().includes(eventSearch.toLowerCase()) ||
        (event.location || '').toLowerCase().includes(eventSearch.toLowerCase())
      )
    : events;

  const filteredPosts = posts.filter(post => {
    const matchesText = !postSearch ||
      (post.content || '').toLowerCase().includes(postSearch.toLowerCase()) ||
      (post.guestName || '').toLowerCase().includes(postSearch.toLowerCase());
      // Removed status from text search as it has its own filter now

    const matchesType = postTypeFilter === 'all' || post.type === postTypeFilter;
    const matchesStatus = postStatusFilter === 'all' || post.status === postStatusFilter;

    let matchesDate = true;
    if (postDateFilter.start || postDateFilter.end) {
        try {
            const postDate = post.createdAt?.toDate ? post.createdAt.toDate() : (post.createdAt ? new Date(post.createdAt) : null);
            if (postDate && !isNaN(postDate.getTime())) {
                if (postDateFilter.start) {
                    const startDate = new Date(postDateFilter.start);
                    startDate.setHours(0, 0, 0, 0); // Start of day
                    matchesDate = matchesDate && postDate >= startDate;
                }
                if (postDateFilter.end) {
                    const endDate = new Date(postDateFilter.end);
                    endDate.setHours(23, 59, 59, 999); // End of day
                    matchesDate = matchesDate && postDate <= endDate;
                }
            } else {
                 matchesDate = false; // Don't match if date is invalid/missing and filtering by date
            }
        } catch (e) {
             matchesDate = false; // Don't match if date parsing fails
        }

    }

    return matchesText && matchesType && matchesStatus && matchesDate;
  });

  // Handler for selecting/deselecting a post for batch operations
  const handlePostSelection = (postId: string, isSelected: boolean) => {
    setSelectedPosts(prev => {
      const newSelection = new Set(prev);
      if (isSelected) {
        newSelection.add(postId);
      } else {
        newSelection.delete(postId);
      }
      return newSelection;
    });
  };

  // Handler for selecting/deselecting all posts
  const handleSelectAllPosts = (selectAll: boolean) => {
    if (selectAll) {
      const newSelection = new Set<string>();
      filteredPosts.forEach(post => newSelection.add(post.id));
      setSelectedPosts(newSelection);
    } else {
      setSelectedPosts(new Set());
    }
  };

  // Batch delete handler
  const handleBatchDelete = async () => {
    if (selectedPosts.size === 0) return;
    
    const confirmDelete = window.confirm(
      `Are you sure you want to delete ${selectedPosts.size} selected posts? This action cannot be undone.`
    );
    
    if (!confirmDelete) return;
    
    setIsBatchDeleting(true);
    setError(null);
    
    try {
      // Create an array of promises to delete all selected posts
      const deletePromises = Array.from(selectedPosts).map(postId => 
        deleteDoc(doc(db, 'posts', postId))
      );
      
      // Execute all deletion operations in parallel
      await Promise.all(deletePromises);
      
      // Update local state to remove deleted posts
      setPosts(prev => prev.filter(post => !selectedPosts.has(post.id)));
      
      // Clear selection after successful deletion
      setSelectedPosts(new Set());
      
      // Show success message (optional)
      console.log(`Successfully deleted ${selectedPosts.size} posts`);
      
    } catch (err: any) {
      console.error("Error batch deleting posts:", err);
      setError(`Failed to delete selected posts: ${err.message}`);
    } finally {
      setIsBatchDeleting(false);
    }
  };

  // --- Styles (Keep common ones, component-specific ones moved) ---
  const containerStyle: React.CSSProperties = {
    padding: '20px',
    maxWidth: '1200px',
    margin: '0 auto'
  };

  const treeContainerStyle: React.CSSProperties = {
    marginTop: '20px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    overflow: 'hidden', // Changed from auto to hidden for cleaner look with border radius
    // maxHeight: '800px' // Consider removing or adjusting if content overflows weirdly
  };

  // Moved to TreeNode component, but keep for reference if needed elsewhere
   const treeNodeStyle: React.CSSProperties = {
       padding: '8px 12px',
       borderBottom: '1px solid #eee',
       // cursor: 'pointer', // Now handled selectively within TreeNode
       display: 'flex',
       alignItems: 'center',
       justifyContent: 'space-between'
   };

   const levelStyle = (level: number): React.CSSProperties => ({
       // paddingLeft: `${level * 20}px`, // Handled within TreeNode
       // borderLeft: level > 0 ? '1px dashed #ccc' : 'none', // Handled within TreeNode
       margin: '0', // Reset margin
       padding: '8px 8px 8px 15px', // Consistent padding for details
       // Adjusted paddingLeft based on level within TreeNode now
   });

   const expandIconStyle: React.CSSProperties = {
       marginRight: '8px',
       display: 'inline-block',
       width: '20px',
       height: '20px',
       textAlign: 'center',
       lineHeight: '20px',
       fontSize: '16px',
       cursor: 'pointer', // Make the icon clickable
   };


  // Button styles (passed as props now)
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

  // Search styles (passed as props now)
  const searchContainerStyle: React.CSSProperties = {
    margin: '0', // Removed top/bottom margin
    padding: '10px 15px', // Match header padding
    backgroundColor: '#f5f5f5',
    // borderRadius: '4px', // Removed, part of treeContainerStyle
    borderBottom: '1px solid #ddd', // Add border like headers
  };

  const searchInputStyle: React.CSSProperties = {
    // width: '100%', // Handled by flex in component
    padding: '8px 12px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    boxSizing: 'border-box',
    fontSize: '14px',
    width: '100%', // Ensure it takes full width in its container
  };

  const inputStyle: React.CSSProperties = { // For selects/dates in search
      width: '100%',
      padding: '8px',
      border: '1px solid #ddd',
      borderRadius: '4px',
      boxSizing: 'border-box'
  };

  // Add style for the section header toggle
  const sectionHeaderStyle: React.CSSProperties = {
      padding: '10px 15px',
      borderBottom: '1px solid #ddd',
      margin: 0,
      backgroundColor: '#f9f9f9',
      cursor: 'pointer',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
  };

  const sectionToggleIconStyle: React.CSSProperties = {
      fontSize: '16px',
      fontWeight: 'bold',
      marginLeft: '10px'
  };

  // Additional styles for batch operations
  const batchActionsStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 15px',
    backgroundColor: selectedPosts.size > 0 ? '#f0f7ff' : '#f5f5f5',
    borderBottom: '1px solid #ddd',
    transition: 'background-color 0.3s',
  };

  const batchDeleteButtonStyle: React.CSSProperties = {
    ...buttonStyle,
    backgroundColor: '#f44336',
    color: 'white',
    padding: '6px 12px',
    fontSize: '14px',
    opacity: isBatchDeleting ? 0.7 : 1,
  };

  const checkboxStyle: React.CSSProperties = {
    marginRight: '10px',
    cursor: 'pointer',
  };


  // --- Render Functions ---

  // Renders Event nodes under a User or in the main Event list
  const renderEventNode = (event: Event, level: number, isSubItem: boolean = false) => {
    if (!event) return null;
    return (
      <TreeNode
        key={event.id}
        item={event}
        type="events"
        level={level}
        isExpanded={expandedEvents.has(event.id)}
        onToggleExpand={(id: string) => toggleNodeExpand(id, 'events')}
        onEdit={handleEdit}
        onDelete={handleDelete}
        isDeleting={isDeleting}
        formatTimestamp={formatTimestamp}
        renderSubItems={(item: User | Event, subLevel: number) => { // Render posts under event
          const postsForEvent = getPostsByEventId(event.id);
          if (postsForEvent.length === 0) {
            return <div style={levelStyle(subLevel)}>No posts found</div>;
          }
          return postsForEvent.map(post => renderPostNode(post, subLevel));
        }}
        // Pass required styles and helpers
        treeNodeStyle={treeNodeStyle}
        levelStyle={levelStyle}
        expandIconStyle={expandIconStyle}
        editButtonStyle={editButtonStyle}
        deleteButtonStyle={deleteButtonStyle}
        getUserById={isSubItem ? undefined : getUserById} // Only pass getUserById for top-level list
      />
    );
  };

  // Renders Post nodes under an Event
  const renderPostNode = (post: Post, level: number) => {
    if (!post) return null;
    // Use PostItem for display within the tree structure (adjust styles if needed)
     return (
       <div key={post.id} style={levelStyle(level)}>
         <PostItem
            post={post}
            getEventById={getEventById} // PostItem doesn't need this, but keeping consistency
            formatTimestamp={formatTimestamp}
            onEdit={handleEdit}
            onDelete={handleDelete}
            isDeleting={isDeleting}
            // Adjust styles for nested view
            style={{ ...treeNodeStyle, paddingLeft: '10px', borderBottom: 'none' }}
            editButtonStyle={editButtonStyle}
            deleteButtonStyle={deleteButtonStyle}
         />
       </div>
     );
  };


  // --- Main Render ---

  if (authLoading || !authUser || role !== 'admin') {
    return (
      <AppLayout>
        <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
          {authLoading ? (
            <div>Loading authentication...</div>
          ) : !authUser ? (
             <div>Redirecting to login...</div>
          ) : (
            <div>You do not have permission to access this page. Redirecting...</div>
          )}
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div style={containerStyle}>
        <h1>Admin Panel</h1>

        {error && (
          <div style={{ color: 'red', marginBottom: '20px', padding: '10px', backgroundColor: '#ffe6e6', borderRadius: '4px' }}>
            Error: {error} <button onClick={() => setError(null)} style={{ marginLeft: '10px', border: 'none', background: 'transparent', color: 'red', cursor: 'pointer' }}>Dismiss</button>
          </div>
        )}

        {isLoading ? (
          <div>Loading data...</div>
        ) : (
          <div style={treeContainerStyle}>
            {/* Users Section */}
            <h2 
              style={{...sectionHeaderStyle, borderTop: 'none'}} 
              onClick={() => setIsUsersCollapsed(!isUsersCollapsed)}
            >
              Users ({filteredUsers.length})
              <span style={sectionToggleIconStyle}>{isUsersCollapsed ? '►' : '▼'}</span>
            </h2>
            {!isUsersCollapsed && (
              <>
                <AdminSearchFilters
                    entityType="users"
                    searchTerm={userSearch}
                    onSearchTermChange={setUserSearch}
                    searchContainerStyle={searchContainerStyle}
                    searchInputStyle={searchInputStyle}
                    inputStyle={inputStyle} // Not used for users, but required by type
                />
                {filteredUsers.length === 0 && <div style={{padding: '10px 15px'}}>No users found matching criteria.</div>}
                {filteredUsers.map(user => (
                  <TreeNode
                    key={user.id}
                    item={user}
                    type="users"
                    level={0}
                    isExpanded={expandedUsers.has(user.id)}
                    onToggleExpand={(id: string) => toggleNodeExpand(id, 'users')}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    isDeleting={isDeleting}
                    isAdminUser={user.role === 'admin'}
                    formatTimestamp={formatTimestamp}
                    renderSubItems={(_item: User | Event, subLevel: number) => { // Render events under user
                        const eventsForUser = getEventsByUserId(user.id);
                        if (eventsForUser.length === 0) {
                          return <div style={levelStyle(subLevel)}>No events found for this user.</div>;
                        }
                        return eventsForUser.map(event => renderEventNode(event, subLevel, true));
                    }}
                    // Pass required styles
                    treeNodeStyle={treeNodeStyle}
                    levelStyle={levelStyle}
                    expandIconStyle={expandIconStyle}
                    editButtonStyle={editButtonStyle}
                    deleteButtonStyle={deleteButtonStyle}
                  />
                ))}
              </>
            )}

            {/* Events Section */}
            <h2 
              style={{...sectionHeaderStyle, borderTop: '1px solid #ddd'}} 
              onClick={() => setIsEventsCollapsed(!isEventsCollapsed)}
            >
              All Events ({filteredEvents.length})
              <span style={sectionToggleIconStyle}>{isEventsCollapsed ? '►' : '▼'}</span>
            </h2>
            {!isEventsCollapsed && (
              <>
                <AdminSearchFilters
                    entityType="events"
                    searchTerm={eventSearch}
                    onSearchTermChange={setEventSearch}
                    searchContainerStyle={searchContainerStyle}
                    searchInputStyle={searchInputStyle}
                    inputStyle={inputStyle} // Not used for events
                />
                {filteredEvents.length === 0 && <div style={{padding: '10px 15px'}}>No events found matching criteria.</div>}
                {filteredEvents.map(event => renderEventNode(event, 0))} {/* Render top-level events */}
              </>
            )}

            {/* Posts Section */}
            <h2 
              style={{...sectionHeaderStyle, borderTop: '1px solid #ddd'}} 
              onClick={() => setIsPostsCollapsed(!isPostsCollapsed)}
            >
              All Posts ({filteredPosts.length})
              <span style={sectionToggleIconStyle}>{isPostsCollapsed ? '►' : '▼'}</span>
            </h2>
            {!isPostsCollapsed && (
              <>
                <AdminSearchFilters
                  entityType="posts"
                  searchTerm={postSearch}
                  onSearchTermChange={setPostSearch}
                  postTypeFilter={postTypeFilter}
                  onPostTypeChange={setPostTypeFilter}
                  postStatusFilter={postStatusFilter}
                  onPostStatusChange={setPostStatusFilter}
                  postDateFilter={postDateFilter}
                  onPostDateChange={setPostDateFilter}
                  searchContainerStyle={searchContainerStyle}
                  searchInputStyle={searchInputStyle}
                  inputStyle={inputStyle}
                />
                
                {/* Batch selection and actions */}
                <div style={batchActionsStyle}>
                  <div>
                    <input
                      type="checkbox"
                      id="select-all-posts"
                      checked={selectedPosts.size > 0 && selectedPosts.size === filteredPosts.length}
                      onChange={(e) => handleSelectAllPosts(e.target.checked)}
                      style={checkboxStyle}
                      disabled={filteredPosts.length === 0 || isBatchDeleting}
                    />
                    <label htmlFor="select-all-posts" style={{ cursor: 'pointer' }}>
                      {selectedPosts.size === 0 
                        ? `Select All (${filteredPosts.length})` 
                        : `Selected ${selectedPosts.size} of ${filteredPosts.length}`}
                    </label>
                  </div>
                  
                  {selectedPosts.size > 0 && (
                    <button
                      onClick={handleBatchDelete}
                      disabled={isBatchDeleting}
                      style={batchDeleteButtonStyle}
                    >
                      {isBatchDeleting ? 'Deleting...' : `Delete Selected (${selectedPosts.size})`}
                    </button>
                  )}
                </div>
                
                {filteredPosts.length === 0 && 
                  <div style={{padding: '10px 15px'}}>No posts found matching criteria.</div>
                }
                
                {filteredPosts.map(post => (
                  <div key={post.id} style={{ display: 'flex', alignItems: 'center' }}>
                    <input
                      type="checkbox"
                      checked={selectedPosts.has(post.id)}
                      onChange={(e) => handlePostSelection(post.id, e.target.checked)}
                      style={{ margin: '0 8px', cursor: 'pointer' }}
                      disabled={isBatchDeleting || isDeleting}
                    />
                    <div style={{ flexGrow: 1 }}>
                      <PostItem
                        post={post}
                        getEventById={getEventById}
                        formatTimestamp={formatTimestamp}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        isDeleting={isDeleting || isBatchDeleting}
                        style={treeNodeStyle}
                        editButtonStyle={editButtonStyle}
                        deleteButtonStyle={deleteButtonStyle}
                      />
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* Edit Modal */}
        <EditModal
          isOpen={isEditing}
          entity={editingEntity}
          formData={editFormData}
          onFormChange={handleFormChange}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          isSaving={isSaving}
        />
      </div>
    </AppLayout>
  );
};

export default AdminPanelPage;