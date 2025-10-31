/**
 * Vendor Management Component Example
 * 
 * This is an example component showing how to integrate vendor invite
 * and membership management into your event settings.
 * 
 * To use this in production:
 * 1. Add this to your event settings tabs
 * 2. Style it to match your design system
 * 3. Add proper error handling and loading states
 * 4. Implement email notifications for invites
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { 
  createVendorInvite, 
  getEventVendorInvites, 
  getEventMemberships,
  deleteVendorInvite,
  deleteEventMembership
} from '@/utils/eventMemberships';
import { VendorInvite, EventMembership } from '@/types/database';

interface VendorManagementProps {
  eventId: string;
}

const VendorManagementExample: React.FC<VendorManagementProps> = ({ eventId }) => {
  const { user } = useAuth();
  const [vendorEmail, setVendorEmail] = useState('');
  const [invites, setInvites] = useState<VendorInvite[]>([]);
  const [memberships, setMemberships] = useState<EventMembership[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load invites and memberships
  useEffect(() => {
    loadData();
  }, [eventId]);

  const loadData = async () => {
    try {
      const [invitesData, membershipsData] = await Promise.all([
        getEventVendorInvites(eventId),
        getEventMemberships(eventId)
      ]);
      
      setInvites(invitesData);
      // Filter to only show vendors
      setMemberships(membershipsData.filter(m => m.role === 'VENDOR_UPLOADER'));
    } catch (err) {
      console.error('Error loading vendor data:', err);
      setError('Failed to load vendor information');
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    if (!user || !vendorEmail.trim()) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      await createVendorInvite(eventId, vendorEmail.trim(), user.uid, 7);
      setVendorEmail('');
      await loadData(); // Refresh list
      alert('Vendor invite sent successfully!');
    } catch (err: any) {
      console.error('Error sending invite:', err);
      setError(err.message || 'Failed to send invite');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteInvite = async (inviteId: string) => {
    if (!window.confirm('Are you sure you want to delete this invite?')) {
      return;
    }

    try {
      await deleteVendorInvite(inviteId);
      await loadData();
    } catch (err: any) {
      console.error('Error deleting invite:', err);
      setError(err.message || 'Failed to delete invite');
    }
  };

  const handleRemoveVendor = async (userId: string) => {
    if (!window.confirm('Are you sure you want to remove this vendor?')) {
      return;
    }

    try {
      await deleteEventMembership(eventId, userId);
      await loadData();
    } catch (err: any) {
      console.error('Error removing vendor:', err);
      setError(err.message || 'Failed to remove vendor');
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString();
  };

  const isInviteExpired = (invite: VendorInvite) => {
    const now = new Date();
    const expiresAt = invite.expiresAt.toDate();
    return now > expiresAt;
  };

  return (
    <div style={{ padding: '20px', maxWidth: '800px' }}>
      <h2>Vendor Management</h2>
      
      {error && (
        <div style={{ 
          color: 'red', 
          padding: '10px', 
          backgroundColor: '#ffe6e6', 
          borderRadius: '4px',
          marginBottom: '20px' 
        }}>
          {error}
        </div>
      )}

      {/* Send Invite Form */}
      <div style={{ marginBottom: '30px' }}>
        <h3>Invite Vendor</h3>
        <form onSubmit={handleSendInvite} style={{ display: 'flex', gap: '10px' }}>
          <input
            type="email"
            value={vendorEmail}
            onChange={(e) => setVendorEmail(e.target.value)}
            placeholder="vendor@example.com"
            style={{
              flex: 1,
              padding: '10px',
              border: '1px solid #ddd',
              borderRadius: '4px'
            }}
            disabled={loading}
          />
          <button
            type="submit"
            style={{
              padding: '10px 20px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
            disabled={loading}
          >
            {loading ? 'Sending...' : 'Send Invite'}
          </button>
        </form>
        <p style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
          Invites expire after 7 days
        </p>
      </div>

      {/* Pending Invites */}
      <div style={{ marginBottom: '30px' }}>
        <h3>Pending Invites ({invites.length})</h3>
        {invites.length === 0 ? (
          <p style={{ color: '#666' }}>No pending invites</p>
        ) : (
          <div style={{ border: '1px solid #ddd', borderRadius: '4px', overflow: 'hidden' }}>
            {invites.map(invite => (
              <div
                key={invite.token}
                style={{
                  padding: '15px',
                  borderBottom: '1px solid #eee',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: isInviteExpired(invite) ? '#f9f9f9' : 'white'
                }}
              >
                <div>
                  <div style={{ fontWeight: 'bold' }}>{invite.email}</div>
                  <div style={{ fontSize: '12px', color: '#666' }}>
                    Created: {formatDate(invite.createdAt)} | 
                    Expires: {formatDate(invite.expiresAt)}
                    {isInviteExpired(invite) && <span style={{ color: 'red' }}> (Expired)</span>}
                    {invite.acceptedAt && <span style={{ color: 'green' }}> (Accepted)</span>}
                  </div>
                </div>
                {!invite.acceptedAt && (
                  <button
                    onClick={() => handleDeleteInvite(invite.token)}
                    style={{
                      padding: '5px 10px',
                      backgroundColor: '#f44336',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer'
                    }}
                  >
                    Delete
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active Vendors */}
      <div>
        <h3>Active Vendors ({memberships.length})</h3>
        {memberships.length === 0 ? (
          <p style={{ color: '#666' }}>No active vendors</p>
        ) : (
          <div style={{ border: '1px solid #ddd', borderRadius: '4px', overflow: 'hidden' }}>
            {memberships.map(membership => (
              <div
                key={`${membership.eventId}_${membership.userId}`}
                style={{
                  padding: '15px',
                  borderBottom: '1px solid #eee',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <div style={{ fontWeight: 'bold' }}>Vendor ID: {membership.userId}</div>
                  <div style={{ fontSize: '12px', color: '#666' }}>
                    Added: {formatDate(membership.createdAt)}
                  </div>
                </div>
                <button
                  onClick={() => handleRemoveVendor(membership.userId)}
                  style={{
                    padding: '5px 10px',
                    backgroundColor: '#f44336',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Instructions */}
      <div style={{ 
        marginTop: '30px', 
        padding: '15px', 
        backgroundColor: '#e3f2fd', 
        borderRadius: '4px' 
      }}>
        <h4>How Vendor Invites Work:</h4>
        <ol style={{ fontSize: '14px', lineHeight: '1.6' }}>
          <li>Enter vendor's email and click "Send Invite"</li>
          <li>A secure invite link with token is generated</li>
          <li>Share the invite link with the vendor (via email, message, etc.)</li>
          <li>Vendor clicks the link and accepts the invite</li>
          <li>They are added as a VENDOR_UPLOADER for your event</li>
          <li>Vendors can then upload photos/content for your event</li>
        </ol>
        <p style={{ fontSize: '12px', color: '#666', marginTop: '10px' }}>
          <strong>Note:</strong> In production, implement automatic email sending instead of manual sharing.
        </p>
      </div>
    </div>
  );
};

export default VendorManagementExample;

