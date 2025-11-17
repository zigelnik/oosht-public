/**
 * AdminSearchFilters Component
 * 
 * Provides search and filtering capabilities for admin panel data.
 * Features:
 * - Basic text search for all entity types (users, events, posts)
 * - Entity-specific placeholders and search hints
 * - Advanced filtering for posts:
 *   - Type filtering (text, image, video)
 *   - Status filtering (pending, approved, rejected)
 *   - Date range filtering with From/To date pickers
 * - Responsive design with proper wrapping on smaller screens
 */
import React from 'react';
import { EntityType } from '@/pages/admin'; // Adjust path if needed

interface AdminSearchFiltersProps {
    entityType: EntityType;
    searchTerm: string;
    onSearchTermChange: (value: string) => void;
    postTypeFilter?: string;
    onPostTypeChange?: (value: string) => void;
    postStatusFilter?: string;
    onPostStatusChange?: (value: string) => void;
    postDateFilter?: { start: string; end: string };
    onPostDateChange?: (value: { start: string; end: string }) => void;
    // Styles
    searchContainerStyle: React.CSSProperties;
    searchInputStyle: React.CSSProperties;
    inputStyle: React.CSSProperties; // For selects/dates
}

const AdminSearchFilters: React.FC<AdminSearchFiltersProps> = ({
    entityType,
    searchTerm,
    onSearchTermChange,
    postTypeFilter,
    onPostTypeChange,
    postStatusFilter,
    onPostStatusChange,
    postDateFilter,
    onPostDateChange,
    searchContainerStyle,
    searchInputStyle,
    inputStyle,
}) => {

    const placeholders: Record<EntityType, string> = {
        users: 'Search users by name, email or role...',
        events: 'Search events by name, type or location...',
        posts: 'Search posts by content or guest name...'
    };

    return (
        <div style={searchContainerStyle}>
            {/* Basic Text Search */}
            <input
                type="text"
                placeholder={placeholders[entityType]}
                value={searchTerm}
                onChange={(e) => onSearchTermChange(e.target.value)}
                style={searchInputStyle}
            />

            {/* Advanced Filters (Only for Posts) */}
            {entityType === 'posts' && onPostTypeChange && onPostStatusChange && onPostDateChange && postTypeFilter && postStatusFilter && postDateFilter && (
                <>
                    <div style={{ display: 'flex', gap: '15px', marginTop: '10px', flexWrap: 'wrap' }}>
                        {/* Type Filter */}
                        <div style={{ flex: '1 1 150px' }}>
                            <label htmlFor="postTypeFilter" style={{ display: 'block', marginBottom: '5px', fontSize: '13px', fontWeight: '500' }}>Post Type:</label>
                            <select
                                id="postTypeFilter"
                                value={postTypeFilter}
                                onChange={(e) => onPostTypeChange(e.target.value)}
                                style={{ ...inputStyle, padding: '6px' }}
                            >
                                <option value="all">All Types</option>
                                <option value="text">Text</option>
                                <option value="image">Image</option>
                                <option value="video">Video</option>
                            </select>
                        </div>

                        {/* Status Filter */}
                        <div style={{ flex: '1 1 150px' }}>
                            <label htmlFor="postStatusFilter" style={{ display: 'block', marginBottom: '5px', fontSize: '13px', fontWeight: '500' }}>Status:</label>
                            <select
                                id="postStatusFilter"
                                value={postStatusFilter}
                                onChange={(e) => onPostStatusChange(e.target.value)}
                                style={{ ...inputStyle, padding: '6px' }}
                            >
                                <option value="all">All Statuses</option>
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                            </select>
                        </div>
                    </div>

                    {/* Date Filter */}
                    <div style={{ display: 'flex', gap: '15px', marginTop: '10px', flexWrap: 'wrap' }}>
                        <div style={{ flex: '1 1 150px' }}>
                            <label htmlFor="postDateStart" style={{ display: 'block', marginBottom: '5px', fontSize: '13px', fontWeight: '500' }}>From Date:</label>
                            <input
                                type="date"
                                id="postDateStart"
                                value={postDateFilter.start}
                                onChange={(e) => onPostDateChange({ ...postDateFilter, start: e.target.value })}
                                style={{ ...inputStyle, padding: '6px' }}
                            />
                        </div>
                        <div style={{ flex: '1 1 150px' }}>
                            <label htmlFor="postDateEnd" style={{ display: 'block', marginBottom: '5px', fontSize: '13px', fontWeight: '500' }}>To Date:</label>
                            <input
                                type="date"
                                id="postDateEnd"
                                value={postDateFilter.end}
                                onChange={(e) => onPostDateChange({ ...postDateFilter, end: e.target.value })}
                                style={{ ...inputStyle, padding: '6px' }}
                            />
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default AdminSearchFilters; 