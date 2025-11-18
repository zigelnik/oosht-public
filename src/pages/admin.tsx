import { useState, useEffect } from 'react';
import type { NextPage } from 'next';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/router';
import { AppLayout } from '@/layouts';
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
} from '@/features/admin';
import { deleteEventImages } from '@/utils/deleteEventImages';

// Type definitions (keep here or move to a types file)
// Add export to EntityType
export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt: any;
  updatedAt?: any;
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
  uploaderId?: string | null;
  uploaderType?: 'VENDOR_UPLOADER' | 'GUEST';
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
  const [isBatchProcessing, setIsBatchProcessing] = useState<boolean>(false);
  
  // State for batch operations on events
  const [selectedEvents, setSelectedEvents] = useState<Set<string>>(new Set());
  const [isBatchDeletingEvents, setIsBatchDeletingEvents] = useState<boolean>(false);
  
  // State for batch operations on users
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [isBatchDeletingUsers, setIsBatchDeletingUsers] = useState<boolean>(false);
  
  // Sorting state
  const [userSortBy, setUserSortBy] = useState<'name' | 'email' | 'createdAt' | 'role'>('createdAt');
  const [eventSortBy, setEventSortBy] = useState<'name' | 'date' | 'createdAt'>('createdAt');
  const [postSortBy, setPostSortBy] = useState<'createdAt' | 'status' | 'type'>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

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

  // Fetch all data function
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
          } as User;
      }).filter(Boolean);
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
              status: data.status || 'approved',
              uploaderId: data.uploaderId || null,
              uploaderType: data.uploaderType || 'GUEST'
          } as Post;
      }).filter(Boolean);
      setPosts(postsData);

    } catch (err: any) {
      // console.error("Error fetching data:", err);
      setError("Failed to load data: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch all data
  useEffect(() => {
    if (authLoading || !authUser || role !== 'admin') return;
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

    // Allow editing admin users (but show warning if changing role)
    if (type === 'users') {
      const userToEdit = users.find(u => u.id === id);
      if (userToEdit && userToEdit.role === 'admin') {
        // Allow editing but warn if they're trying to remove admin privileges
        // This will be handled in the form submission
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
      // console.error("Error fetching document:", err);
      setError("Failed to load document: " + err.message);
      // Reset editing state on error
      setIsEditing(false);
      setEditingEntity(null);
    }
  };

  // Handle form input changes (passed to EditModal)
  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    
    setEditFormData((prev: any) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Handle form submission (passed to EditModal)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntity) return;

    // Check if we're removing admin privileges from an admin user
    if (editingEntity.type === 'users') {
      const userToEdit = users.find(u => u.id === editingEntity.id);
      if (userToEdit && userToEdit.role === 'admin' && editFormData.role !== 'admin') {
        const confirmChange = window.confirm(
          `⚠️ WARNING: You are about to remove admin privileges from ${userToEdit.name || userToEdit.email}.\n\n` +
          `This will revoke their admin access. Are you sure you want to continue?`
        );
        if (!confirmChange) {
          return; // User cancelled
        }
      }
      
      // Prevent removing admin privileges from yourself
      if (authUser && editingEntity.id === authUser.uid && editFormData.role !== 'admin') {
        setError("You cannot remove admin privileges from yourself. Ask another admin to do this.");
        return;
      }
    }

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
      // console.error("Error updating document:", err);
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
        }

        // Fetch the full event document to get designSettings for image deletion
        const eventDocRef = doc(db, 'events', eventId);
        const eventDocSnap = await getDoc(eventDocRef);
        const fullEventData = eventDocSnap.exists() ? eventDocSnap.data() : null;

        // Delete all images from R2 storage before deleting Firestore documents
        try {
          const imageDeletionResult = await deleteEventImages(eventId, fullEventData as any);
          if (imageDeletionResult.failed > 0) {
            // Log errors but continue with deletion
            console.warn('Some images failed to delete:', imageDeletionResult.errors);
          }
        } catch (imageError: any) {
          // Log error but continue with deletion
          console.warn('Error deleting event images:', imageError);
        }

        // Delete all posts associated with this event from Firestore
        if (postsToDelete.length > 0) {
          const deletionPromises = postsToDelete.map(post => 
            deleteDoc(doc(db, 'posts', post.id))
          );
          
          await Promise.all(deletionPromises);
          // console.log(`Deleted ${postsToDelete.length} posts associated with event ${eventId}`);
          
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
        // Get the post data before deletion to access eventId and guestId
        const postToDelete = posts.find(p => p.id === id);
        
        // Delete the post
        await deleteDoc(doc(db, 'posts', id));
        
        // Delete associated eventGuests entry if it exists
        if (postToDelete && postToDelete.eventId && postToDelete.guestId) {
          try {
            const eventGuestDocId = `${postToDelete.eventId}_${postToDelete.guestId}`;
            await deleteDoc(doc(db, 'eventGuests', eventGuestDocId));
          } catch (eventGuestError) {
            // console.warn('Error deleting eventGuests entry:', eventGuestError);
            // Continue even if eventGuests deletion fails (document might not exist)
          }
        }
        
        setPosts(prev => prev.filter(item => item.id !== id));
      }

    } catch (err: any) {
      // console.error("Error deleting document:", err);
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

  // Sort functions
  const sortUsers = (usersList: User[]) => {
    const sorted = [...usersList].sort((a, b) => {
      let aVal: any, bVal: any;
      
      switch (userSortBy) {
        case 'name':
          aVal = (a.name || '').toLowerCase();
          bVal = (b.name || '').toLowerCase();
          break;
        case 'email':
          aVal = (a.email || '').toLowerCase();
          bVal = (b.email || '').toLowerCase();
          break;
        case 'role':
          aVal = a.role || '';
          bVal = b.role || '';
          break;
        case 'createdAt':
        default:
          aVal = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
          bVal = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
          break;
      }
      
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  };

  const sortEvents = (eventsList: Event[]) => {
    const sorted = [...eventsList].sort((a, b) => {
      let aVal: any, bVal: any;
      
      switch (eventSortBy) {
        case 'name':
          aVal = (a.name || '').toLowerCase();
          bVal = (b.name || '').toLowerCase();
          break;
        case 'date':
          aVal = new Date(a.date || '').getTime();
          bVal = new Date(b.date || '').getTime();
          break;
        case 'createdAt':
        default:
          aVal = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
          bVal = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
          break;
      }
      
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  };

  const sortPosts = (postsList: Post[]) => {
    const sorted = [...postsList].sort((a, b) => {
      let aVal: any, bVal: any;
      
      switch (postSortBy) {
        case 'status':
          aVal = a.status || '';
          bVal = b.status || '';
          break;
        case 'type':
          aVal = a.type || '';
          bVal = b.type || '';
          break;
        case 'createdAt':
        default:
          aVal = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
          bVal = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
          break;
      }
      
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  };

  // Calculate statistics
  const stats = {
    totalUsers: users.length,
    totalEvents: events.length,
    totalPosts: posts.length,
    pendingPosts: posts.filter(p => p.status === 'pending').length,
    approvedPosts: posts.filter(p => p.status === 'approved').length,
    hiddenPosts: posts.filter(p => p.status === 'hidden').length,
    rejectedPosts: posts.filter(p => p.status === 'rejected').length,
    imagePosts: posts.filter(p => p.type === 'image').length,
    textPosts: posts.filter(p => p.type === 'text').length,
    adminUsers: users.filter(u => u.role === 'admin').length,
  };

  // Filter functions for search
  const filteredUsers = sortUsers(userSearch
    ? users.filter(user =>
        (user.name || '').toLowerCase().includes(userSearch.toLowerCase()) ||
        user.email.toLowerCase().includes(userSearch.toLowerCase()) ||
        (user.role || '').toLowerCase().includes(userSearch.toLowerCase())
      )
    : users);

  const filteredEvents = sortEvents(eventSearch
    ? events.filter(event =>
        (event.name || '').toLowerCase().includes(eventSearch.toLowerCase()) ||
        (event.type || '').toLowerCase().includes(eventSearch.toLowerCase()) ||
        (event.location || '').toLowerCase().includes(eventSearch.toLowerCase())
      )
    : events);

  const filteredPosts = sortPosts(posts.filter(post => {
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
  }));

  // Handler for selecting/deselecting an event for batch operations
  const handleEventSelection = (eventId: string, isSelected: boolean) => {
    setSelectedEvents(prev => {
      const newSelection = new Set(prev);
      if (isSelected) {
        newSelection.add(eventId);
      } else {
        newSelection.delete(eventId);
      }
      return newSelection;
    });
  };

  // Handler for selecting/deselecting all events
  const handleSelectAllEvents = (selectAll: boolean) => {
    if (selectAll) {
      const newSelection = new Set<string>();
      filteredEvents.forEach(event => newSelection.add(event.id));
      setSelectedEvents(newSelection);
    } else {
      setSelectedEvents(new Set());
    }
  };

  // Batch delete events handler
  const handleBatchDeleteEvents = async () => {
    if (selectedEvents.size === 0) return;
    
    // Count total posts that will be deleted
    const totalPostsToDelete = posts.filter(post => 
      Array.from(selectedEvents).includes(post.eventId)
    ).length;
    
    const confirmMessage = totalPostsToDelete > 0
      ? `⚠️ WARNING: You are about to delete ${selectedEvents.size} event(s) and ${totalPostsToDelete} associated post(s).\n\nThis action cannot be undone. Continue?`
      : `Are you sure you want to delete ${selectedEvents.size} selected event(s)? This action cannot be undone.`;
    
    if (!window.confirm(confirmMessage)) return;
    
    setIsBatchDeletingEvents(true);
    setError(null);
    
    try {
      // Delete all images from R2 storage for all selected events
      const imageDeletionPromises = Array.from(selectedEvents).map(async (eventId) => {
        try {
          // Fetch the full event document to get designSettings
          const eventDocRef = doc(db, 'events', eventId);
          const eventDocSnap = await getDoc(eventDocRef);
          const fullEventData = eventDocSnap.exists() ? eventDocSnap.data() : null;
          
          const result = await deleteEventImages(eventId, fullEventData as any);
          return result;
        } catch (error: any) {
          console.warn(`Error deleting images for event ${eventId}:`, error);
          return { deleted: 0, failed: 0, errors: [] as string[] };
        }
      });
      
      await Promise.all(imageDeletionPromises);

      // Delete all posts associated with selected events first
      const postsToDelete = posts.filter(post => 
        Array.from(selectedEvents).includes(post.eventId)
      );
      
      if (postsToDelete.length > 0) {
        const deletePostPromises = postsToDelete.map(post => 
          deleteDoc(doc(db, 'posts', post.id))
        );
        await Promise.all(deletePostPromises);
        // console.log(`Deleted ${postsToDelete.length} posts associated with events`);
        
        // Update local posts state
        setPosts(prev => prev.filter(post => !Array.from(selectedEvents).includes(post.eventId)));
      }
      
      // Delete all selected events
      const deleteEventPromises = Array.from(selectedEvents).map(eventId => 
        deleteDoc(doc(db, 'events', eventId))
      );
      
      await Promise.all(deleteEventPromises);
      
      // Update user events arrays
      const eventsToDelete = events.filter(e => selectedEvents.has(e.id));
      const userIdsToUpdate = new Set(eventsToDelete.map(e => e.userId).filter(Boolean));
      
      for (const userId of userIdsToUpdate) {
        const userRef = doc(db, 'users', userId);
        const userDoc = await getDoc(userRef);
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          if (userData.events && Array.isArray(userData.events)) {
            const updatedEvents = userData.events.filter((eventId: string) => 
              !Array.from(selectedEvents).includes(eventId)
            );
            await updateDoc(userRef, { events: updatedEvents });
            
            // Update local users state
            setUsers(prev => prev.map(user => {
              if (user.id === userId) {
                return {
                  ...user,
                  events: user.events?.filter(eventId => !Array.from(selectedEvents).includes(eventId)) || []
                };
              }
              return user;
            }));
          }
        }
      }
      
      // Update local events state
      setEvents(prev => prev.filter(event => !selectedEvents.has(event.id)));
      
      // Clear selection
      setSelectedEvents(new Set());
      
      // console.log(`Successfully deleted ${selectedEvents.size} events`);
      
    } catch (err: any) {
      // console.error("Error batch deleting events:", err);
      setError(`Failed to delete selected events: ${err.message}`);
    } finally {
      setIsBatchDeletingEvents(false);
    }
  };

  // Handler for selecting/deselecting a user for batch operations
  const handleUserSelection = (userId: string, isSelected: boolean) => {
    setSelectedUsers(prev => {
      const newSelection = new Set(prev);
      if (isSelected) {
        newSelection.add(userId);
      } else {
        newSelection.delete(userId);
      }
      return newSelection;
    });
  };

  // Handler for selecting/deselecting all users
  const handleSelectAllUsers = (selectAll: boolean) => {
    if (selectAll) {
      const newSelection = new Set<string>();
      filteredUsers.forEach(user => {
        // Don't include admin users or yourself
        if (user.role !== 'admin' && (!authUser || user.id !== authUser.uid)) {
          newSelection.add(user.id);
        }
      });
      setSelectedUsers(newSelection);
    } else {
      setSelectedUsers(new Set());
    }
  };

  // Batch delete users handler
  const handleBatchDeleteUsers = async () => {
    if (selectedUsers.size === 0) return;
    
    const confirmMessage = `⚠️ WARNING: You are about to delete ${selectedUsers.size} user(s).\n\nThis action cannot be undone. Continue?`;
    
    if (!window.confirm(confirmMessage)) return;
    
    setIsBatchDeletingUsers(true);
    setError(null);
    
    try {
      const deletePromises = Array.from(selectedUsers).map(userId => 
        deleteDoc(doc(db, 'users', userId))
      );
      
      await Promise.all(deletePromises);
      
      // Update local state
      setUsers(prev => prev.filter(user => !selectedUsers.has(user.id)));
      
      // Clear selection
      setSelectedUsers(new Set());
      
      // console.log(`Successfully deleted ${selectedUsers.size} users`);
      
    } catch (err: any) {
      // console.error("Error batch deleting users:", err);
      setError(`Failed to delete selected users: ${err.message}`);
    } finally {
      setIsBatchDeletingUsers(false);
    }
  };

  // Batch role change for users
  const handleBatchRoleChange = async (newRole: string) => {
    if (selectedUsers.size === 0) return;
    
    // Prevent assigning admin role to multiple users at once (security)
    if (newRole === 'admin') {
      setError("Cannot assign admin role to multiple users at once. Please assign admin role individually.");
      return;
    }
    
    setIsBatchProcessing(true);
    setError(null);
    
    try {
      const updatePromises = Array.from(selectedUsers).map(userId => 
        updateDoc(doc(db, 'users', userId), { role: newRole })
      );
      
      await Promise.all(updatePromises);
      
      // Update local state
      setUsers(prev => prev.map(user => 
        selectedUsers.has(user.id) ? { ...user, role: newRole } : user
      ));
      
      // Clear selection
      setSelectedUsers(new Set());
      
      // console.log(`Successfully updated ${selectedUsers.size} users to ${newRole}`);
      
    } catch (err: any) {
      // console.error("Error batch updating user roles:", err);
      setError(`Failed to update selected users: ${err.message}`);
    } finally {
      setIsBatchProcessing(false);
    }
  };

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
      // Get the posts to be deleted to access their eventId and guestId
      const postsToDelete = posts.filter(post => selectedPosts.has(post.id));
      
      // Create an array of promises to delete all selected posts
      const deletePromises = Array.from(selectedPosts).map(postId => 
        deleteDoc(doc(db, 'posts', postId))
      );
      
      // Execute all deletion operations in parallel
      await Promise.all(deletePromises);
      
      // Delete associated eventGuests entries
      const eventGuestDeletePromises = postsToDelete
        .filter(post => post.eventId && post.guestId)
        .map(post => {
          const eventGuestDocId = `${post.eventId}_${post.guestId}`;
          return deleteDoc(doc(db, 'eventGuests', eventGuestDocId)).catch(err => {
            // console.warn('Error deleting eventGuests entry:', err);
            // Continue even if eventGuests deletion fails
          });
        });
      
      await Promise.all(eventGuestDeletePromises);
      
      // Update local state to remove deleted posts
      setPosts(prev => prev.filter(post => !selectedPosts.has(post.id)));
      
      // Clear selection after successful deletion
      setSelectedPosts(new Set());
      
      // Show success message (optional)
      // console.log(`Successfully deleted ${selectedPosts.size} posts`);
      
    } catch (err: any) {
      // console.error("Error batch deleting posts:", err);
      setError(`Failed to delete selected posts: ${err.message}`);
    } finally {
      setIsBatchDeleting(false);
    }
  };

  // Batch status update handler
  const handleBatchStatusUpdate = async (newStatus: 'approved' | 'rejected' | 'hidden' | 'pending') => {
    if (selectedPosts.size === 0) return;
    
    setIsBatchProcessing(true);
    setError(null);
    
    try {
      const updatePromises = Array.from(selectedPosts).map(postId => 
        updateDoc(doc(db, 'posts', postId), { status: newStatus })
      );
      
      await Promise.all(updatePromises);
      
      // Update local state
      setPosts(prev => prev.map(post => 
        selectedPosts.has(post.id) ? { ...post, status: newStatus } : post
      ));
      
      // Clear selection
      setSelectedPosts(new Set());
      
      // console.log(`Successfully updated ${selectedPosts.size} posts to ${newStatus}`);
      
    } catch (err: any) {
      // console.error("Error batch updating posts:", err);
      setError(`Failed to update selected posts: ${err.message}`);
    } finally {
      setIsBatchProcessing(false);
    }
  };

  // Quick role assignment for users
  const handleQuickRoleChange = async (userId: string, newRole: string) => {
    if (!userId || !newRole) return;
    
    const userToUpdate = users.find(u => u.id === userId);
    
    // Prevent removing admin privileges from yourself
    if (authUser && userId === authUser.uid && newRole !== 'admin') {
      setError("You cannot remove admin privileges from yourself. Ask another admin to do this.");
      return;
    }
    
    // Warn if removing admin privileges from an admin user
    if (userToUpdate && userToUpdate.role === 'admin' && newRole !== 'admin') {
      const confirmChange = window.confirm(
        `⚠️ WARNING: You are about to remove admin privileges from ${userToUpdate.name || userToUpdate.email}.\n\n` +
        `This will revoke their admin access. Are you sure you want to continue?`
      );
      if (!confirmChange) {
        return; // User cancelled
      }
    }
    
    try {
      await updateDoc(doc(db, 'users', userId), { role: newRole });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
      // console.log(`Successfully updated user role to ${newRole}`);
    } catch (err: any) {
      // console.error("Error updating user role:", err);
      setError(`Failed to update user role: ${err.message}`);
    }
  };

  // Quick post status change
  const handleQuickPostStatusChange = async (postId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'posts', postId), { status: newStatus });
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, status: newStatus } : p));
      // console.log(`Successfully updated post status to ${newStatus}`);
    } catch (err: any) {
      // console.error("Error updating post status:", err);
      setError(`Failed to update post status: ${err.message}`);
    }
  };

  // Export data to CSV
  const exportToCSV = (data: any[], filename: string, headers: string[]) => {
    const csvContent = [
      headers.join(','),
      ...data.map(row => Object.values(row).map(val => {
        const str = String(val || '');
        return str.includes(',') ? `"${str.replace(/"/g, '""')}"` : str;
      }).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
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
    flexWrap: 'wrap',
    gap: '10px'
  };

  const batchActionsStyleEvents: React.CSSProperties = {
    ...batchActionsStyle,
    backgroundColor: selectedEvents.size > 0 ? '#fff3cd' : '#f5f5f5',
  };

  const batchActionsStyleUsers: React.CSSProperties = {
    ...batchActionsStyle,
    backgroundColor: selectedUsers.size > 0 ? '#e7f3ff' : '#f5f5f5',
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
        <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }} />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div style={containerStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h1 style={{ margin: 0 }}>Admin Panel</h1>
          <button
            onClick={fetchAllData}
            disabled={isLoading}
            style={{
              padding: '8px 16px',
              backgroundColor: '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              fontSize: '14px',
              opacity: isLoading ? 0.6 : 1
            }}
          >
            {isLoading ? '⏳ Loading...' : '🔄 Refresh Data'}
          </button>
        </div>

        {error && (
          <div style={{ color: 'red', marginBottom: '20px', padding: '10px', backgroundColor: '#ffe6e6', borderRadius: '4px' }}>
            Error: {error} <button onClick={() => setError(null)} style={{ marginLeft: '10px', border: 'none', background: 'transparent', color: 'red', cursor: 'pointer' }}>Dismiss</button>
          </div>
        )}

        {/* Statistics Dashboard */}
        {!isLoading && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '15px',
            marginBottom: '30px',
            padding: '20px',
            backgroundColor: '#f9f9f9',
            borderRadius: '8px',
            border: '1px solid #ddd'
          }}>
            <div style={{ textAlign: 'center', padding: '15px', backgroundColor: 'white', borderRadius: '6px' }}>
              <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#2196F3' }}>{stats.totalUsers}</div>
              <div style={{ fontSize: '14px', color: '#666', marginTop: '5px' }}>Total Users</div>
              <div style={{ fontSize: '12px', color: '#999', marginTop: '5px' }}>({stats.adminUsers} admins)</div>
            </div>
            <div style={{ textAlign: 'center', padding: '15px', backgroundColor: 'white', borderRadius: '6px' }}>
              <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#4CAF50' }}>{stats.totalEvents}</div>
              <div style={{ fontSize: '14px', color: '#666', marginTop: '5px' }}>Total Events</div>
            </div>
            <div style={{ textAlign: 'center', padding: '15px', backgroundColor: 'white', borderRadius: '6px' }}>
              <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#FF9800' }}>{stats.totalPosts}</div>
              <div style={{ fontSize: '14px', color: '#666', marginTop: '5px' }}>Total Posts</div>
              <div style={{ fontSize: '12px', color: '#999', marginTop: '5px' }}>
                {stats.imagePosts} images, {stats.textPosts} text
              </div>
            </div>
            <div style={{ textAlign: 'center', padding: '15px', backgroundColor: 'white', borderRadius: '6px' }}>
              <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#FF5722' }}>{stats.pendingPosts}</div>
              <div style={{ fontSize: '14px', color: '#666', marginTop: '5px' }}>Pending Posts</div>
              <div style={{ fontSize: '12px', color: '#999', marginTop: '5px' }}>
                {stats.approvedPosts} approved, {stats.hiddenPosts} hidden, {stats.rejectedPosts} rejected
              </div>
            </div>
          </div>
        )}

        {isLoading ? (
          <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }} />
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
                <div style={{ ...searchContainerStyle, display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <AdminSearchFilters
                      entityType="users"
                      searchTerm={userSearch}
                      onSearchTermChange={setUserSearch}
                      searchContainerStyle={{ ...searchContainerStyle, flex: 1, minWidth: '200px' }}
                      searchInputStyle={searchInputStyle}
                      inputStyle={inputStyle}
                  />
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <label style={{ fontSize: '12px', color: '#666' }}>Sort by:</label>
                    <select
                      value={userSortBy}
                      onChange={(e) => setUserSortBy(e.target.value as any)}
                      style={{ ...inputStyle, padding: '6px', fontSize: '12px', width: 'auto' }}
                    >
                      <option value="createdAt">Date Created</option>
                      <option value="name">Name</option>
                      <option value="email">Email</option>
                      <option value="role">Role</option>
                    </select>
                    <button
                      onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
                      style={{ ...buttonStyle, padding: '6px 10px', fontSize: '12px' }}
                      title={`Sort ${sortDirection === 'asc' ? 'Descending' : 'Ascending'}`}
                    >
                      {sortDirection === 'asc' ? '↑' : '↓'}
                    </button>
                    <button
                      onClick={() => exportToCSV(filteredUsers, 'users', ['ID', 'Name', 'Email', 'Role', 'Created At'])}
                      style={{ ...buttonStyle, backgroundColor: '#4CAF50', color: 'white', padding: '6px 10px', fontSize: '12px' }}
                      title="Export to CSV"
                    >
                      📥 Export
                    </button>
                  </div>
                </div>
                {filteredUsers.length === 0 && <div style={{padding: '10px 15px'}}>No users found matching criteria.</div>}
                
                {/* Batch selection and actions for users */}
                <div style={batchActionsStyleUsers}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        id="select-all-users"
                        checked={selectedUsers.size > 0 && selectedUsers.size === filteredUsers.filter(u => u.role !== 'admin' && (!authUser || u.id !== authUser.uid)).length}
                        onChange={(e) => handleSelectAllUsers(e.target.checked)}
                        style={checkboxStyle}
                        disabled={filteredUsers.length === 0 || isBatchDeletingUsers || isBatchProcessing}
                      />
                      <label htmlFor="select-all-users" style={{ cursor: 'pointer' }}>
                        {selectedUsers.size === 0 
                          ? `Select All (${filteredUsers.filter(u => u.role !== 'admin' && (!authUser || u.id !== authUser.uid)).length})` 
                          : `Selected ${selectedUsers.size} of ${filteredUsers.filter(u => u.role !== 'admin' && (!authUser || u.id !== authUser.uid)).length}`}
                      </label>
                    </div>
                    
                    {selectedUsers.size > 0 && (
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <select
                          onChange={(e) => {
                            if (e.target.value) {
                              handleBatchRoleChange(e.target.value);
                            }
                          }}
                          style={{ ...inputStyle, padding: '6px', fontSize: '12px', width: 'auto' }}
                          disabled={isBatchProcessing || isBatchDeletingUsers}
                          defaultValue=""
                        >
                          <option value="">Change Role...</option>
                          <option value="eventManager">Set to Event Manager</option>
                          <option value="user">Set to User</option>
                        </select>
                        <button
                          onClick={handleBatchDeleteUsers}
                          disabled={isBatchDeletingUsers || isBatchProcessing}
                          style={{ ...buttonStyle, backgroundColor: '#f44336', color: 'white', padding: '6px 12px', fontSize: '12px', opacity: (isBatchDeletingUsers || isBatchProcessing) ? 0.6 : 1 }}
                        >
                          {isBatchDeletingUsers ? 'Deleting...' : `🗑️ Delete (${selectedUsers.size})`}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                
                {filteredUsers.map(user => (
                  <div key={user.id} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      type="checkbox"
                      checked={selectedUsers.has(user.id)}
                      onChange={(e) => handleUserSelection(user.id, e.target.checked)}
                      style={{ margin: '0 8px', cursor: 'pointer' }}
                      disabled={isBatchDeletingUsers || isDeleting || user.role === 'admin' || (authUser && user.id === authUser.uid)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div style={{ flexGrow: 1, position: 'relative' }}>
                    <TreeNode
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
                    {/* Quick Role Change */}
                    <div style={{ position: 'absolute', right: '120px', top: '8px', display: 'flex', gap: '4px' }}>
                      <select
                        value={user.role || ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            handleQuickRoleChange(user.id, e.target.value);
                          }
                        }}
                        style={{ 
                          ...inputStyle, 
                          padding: '4px 8px', 
                          fontSize: '11px', 
                          width: 'auto',
                          backgroundColor: user.role === 'admin' ? '#fff3cd' : 'white',
                          borderColor: user.role === 'admin' ? '#ffc107' : '#ddd'
                        }}
                        onClick={(e) => e.stopPropagation()}
                        disabled={authUser && user.id === authUser.uid && user.role === 'admin'}
                        title={authUser && user.id === authUser.uid && user.role === 'admin' 
                          ? "Cannot remove your own admin privileges" 
                          : user.role === 'admin' 
                            ? "Change role to remove admin privileges" 
                            : "Change user role"}
                      >
                        <option value="">Set Role</option>
                        <option value="admin">Admin</option>
                        <option value="eventManager">Event Manager</option>
                        <option value="user">User</option>
                      </select>
                    </div>
                    </div>
                  </div>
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
                <div style={{ ...searchContainerStyle, display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <AdminSearchFilters
                      entityType="events"
                      searchTerm={eventSearch}
                      onSearchTermChange={setEventSearch}
                      searchContainerStyle={{ ...searchContainerStyle, flex: 1, minWidth: '200px' }}
                      searchInputStyle={searchInputStyle}
                      inputStyle={inputStyle}
                  />
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <label style={{ fontSize: '12px', color: '#666' }}>Sort by:</label>
                    <select
                      value={eventSortBy}
                      onChange={(e) => setEventSortBy(e.target.value as any)}
                      style={{ ...inputStyle, padding: '6px', fontSize: '12px', width: 'auto' }}
                    >
                      <option value="createdAt">Date Created</option>
                      <option value="name">Name</option>
                      <option value="date">Event Date</option>
                    </select>
                    <button
                      onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
                      style={{ ...buttonStyle, padding: '6px 10px', fontSize: '12px' }}
                      title={`Sort ${sortDirection === 'asc' ? 'Descending' : 'Ascending'}`}
                    >
                      {sortDirection === 'asc' ? '↑' : '↓'}
                    </button>
                    <button
                      onClick={() => exportToCSV(filteredEvents, 'events', ['ID', 'Name', 'Date', 'Type', 'Location', 'User ID', 'Created At'])}
                      style={{ ...buttonStyle, backgroundColor: '#4CAF50', color: 'white', padding: '6px 10px', fontSize: '12px' }}
                      title="Export to CSV"
                    >
                      📥 Export
                    </button>
                  </div>
                </div>
                {filteredEvents.length === 0 && <div style={{padding: '10px 15px'}}>No events found matching criteria.</div>}
                
                {/* Batch selection and actions for events */}
                <div style={batchActionsStyleEvents}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        id="select-all-events"
                        checked={selectedEvents.size > 0 && selectedEvents.size === filteredEvents.length}
                        onChange={(e) => handleSelectAllEvents(e.target.checked)}
                        style={checkboxStyle}
                        disabled={filteredEvents.length === 0 || isBatchDeletingEvents}
                      />
                      <label htmlFor="select-all-events" style={{ cursor: 'pointer' }}>
                        {selectedEvents.size === 0 
                          ? `Select All (${filteredEvents.length})` 
                          : `Selected ${selectedEvents.size} of ${filteredEvents.length}`}
                      </label>
                    </div>
                    
                    {selectedEvents.size > 0 && (
                      <button
                        onClick={handleBatchDeleteEvents}
                        disabled={isBatchDeletingEvents}
                        style={{ ...buttonStyle, backgroundColor: '#f44336', color: 'white', padding: '6px 12px', fontSize: '12px', opacity: isBatchDeletingEvents ? 0.6 : 1 }}
                      >
                        {isBatchDeletingEvents ? 'Deleting...' : `🗑️ Delete (${selectedEvents.size})`}
                      </button>
                    )}
                  </div>
                </div>
                
                {filteredEvents.map(event => (
                  <div key={event.id} style={{ display: 'flex', alignItems: 'center' }}>
                    <input
                      type="checkbox"
                      checked={selectedEvents.has(event.id)}
                      onChange={(e) => handleEventSelection(event.id, e.target.checked)}
                      style={{ margin: '0 8px', cursor: 'pointer' }}
                      disabled={isBatchDeletingEvents || isDeleting}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div style={{ flexGrow: 1 }}>
                      {renderEventNode(event, 0)}
                    </div>
                  </div>
                ))}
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        id="select-all-posts"
                        checked={selectedPosts.size > 0 && selectedPosts.size === filteredPosts.length}
                        onChange={(e) => handleSelectAllPosts(e.target.checked)}
                        style={checkboxStyle}
                        disabled={filteredPosts.length === 0 || isBatchDeleting || isBatchProcessing}
                      />
                      <label htmlFor="select-all-posts" style={{ cursor: 'pointer' }}>
                        {selectedPosts.size === 0 
                          ? `Select All (${filteredPosts.length})` 
                          : `Selected ${selectedPosts.size} of ${filteredPosts.length}`}
                      </label>
                    </div>
                    
                    {selectedPosts.size > 0 && (
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          onClick={() => handleBatchStatusUpdate('approved')}
                          disabled={isBatchProcessing || isBatchDeleting}
                          style={{ ...buttonStyle, backgroundColor: '#4CAF50', color: 'white', padding: '6px 12px', fontSize: '12px', opacity: (isBatchProcessing || isBatchDeleting) ? 0.6 : 1 }}
                        >
                          ✓ Approve ({selectedPosts.size})
                        </button>
                        <button
                          onClick={() => handleBatchStatusUpdate('rejected')}
                          disabled={isBatchProcessing || isBatchDeleting}
                          style={{ ...buttonStyle, backgroundColor: '#FF5722', color: 'white', padding: '6px 12px', fontSize: '12px', opacity: (isBatchProcessing || isBatchDeleting) ? 0.6 : 1 }}
                        >
                          ✗ Reject ({selectedPosts.size})
                        </button>
                        <button
                          onClick={() => handleBatchStatusUpdate('hidden')}
                          disabled={isBatchProcessing || isBatchDeleting}
                          style={{ ...buttonStyle, backgroundColor: '#FF9800', color: 'white', padding: '6px 12px', fontSize: '12px', opacity: (isBatchProcessing || isBatchDeleting) ? 0.6 : 1 }}
                        >
                          👁️ Hide ({selectedPosts.size})
                        </button>
                        <button
                          onClick={handleBatchDelete}
                          disabled={isBatchDeleting || isBatchProcessing}
                          style={batchDeleteButtonStyle}
                        >
                          {isBatchDeleting ? 'Deleting...' : `🗑️ Delete (${selectedPosts.size})`}
                        </button>
                      </div>
                    )}
                  </div>
                  
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <label style={{ fontSize: '12px', color: '#666' }}>Sort by:</label>
                    <select
                      value={postSortBy}
                      onChange={(e) => setPostSortBy(e.target.value as any)}
                      style={{ ...inputStyle, padding: '6px', fontSize: '12px', width: 'auto' }}
                    >
                      <option value="createdAt">Date Created</option>
                      <option value="status">Status</option>
                      <option value="type">Type</option>
                    </select>
                    <button
                      onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
                      style={{ ...buttonStyle, padding: '6px 10px', fontSize: '12px' }}
                      title={`Sort ${sortDirection === 'asc' ? 'Descending' : 'Ascending'}`}
                    >
                      {sortDirection === 'asc' ? '↑' : '↓'}
                    </button>
                    <button
                      onClick={() => exportToCSV(filteredPosts, 'posts', ['ID', 'Content', 'Guest Name', 'Event ID', 'Type', 'Status', 'Created At'])}
                      style={{ ...buttonStyle, backgroundColor: '#4CAF50', color: 'white', padding: '6px 10px', fontSize: '12px' }}
                      title="Export to CSV"
                    >
                      📥 Export
                    </button>
                  </div>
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                        {/* Quick Status Change */}
                        <select
                          value={post.status}
                          onChange={(e) => handleQuickPostStatusChange(post.id, e.target.value)}
                          style={{ ...inputStyle, padding: '4px 8px', fontSize: '11px', width: 'auto', minWidth: '100px' }}
                          onClick={(e) => e.stopPropagation()}
                          disabled={isDeleting || isBatchDeleting || isBatchProcessing}
                        >
                          <option value="pending">Pending</option>
                          <option value="approved">Approved</option>
                          <option value="rejected">Rejected</option>
                          <option value="hidden">Hidden</option>
                        </select>
                      </div>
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