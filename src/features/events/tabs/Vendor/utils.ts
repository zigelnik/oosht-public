/**
 * Vendor Tab Utility Functions
 */

interface VendorInvite {
  id: string;
  eventId: string;
  email: string;
  role: string;
  token: string;
  expiresAt: any;
  acceptedAt?: any;
  createdAt: any;
  createdBy: string;
}

interface EventMembership {
  eventId: string;
  userId: string;
  role: string;
  createdAt: any;
  addedBy?: string;
  userEmail?: string;
  id?: string;
  disabled?: boolean;
}

/**
 * Format date for display
 */
export const formatDate = (timestamp: any): string => {
  if (!timestamp) return 'N/A';
  try {
    if (timestamp.toDate && typeof timestamp.toDate === 'function') {
      return timestamp.toDate().toLocaleDateString('he-IL');
    }
    if (timestamp._seconds !== undefined) {
      return new Date(timestamp._seconds * 1000).toLocaleDateString('he-IL');
    }
    if (timestamp.seconds !== undefined) {
      return new Date(timestamp.seconds * 1000).toLocaleDateString('he-IL');
    }
    const date = new Date(timestamp);
    if (!isNaN(date.getTime())) {
      return date.toLocaleDateString('he-IL');
    }
    return 'N/A';
  } catch (error) {
    // console.error('Error formatting date:', error, timestamp);
    return 'N/A';
  }
};

/**
 * Check if invite is expired
 */
export const isInviteExpired = (invite: VendorInvite): boolean => {
  if (!invite.expiresAt) return false;
  try {
    const now = new Date();
    let expiresAt: Date;

    if (invite.expiresAt.toDate && typeof invite.expiresAt.toDate === 'function') {
      expiresAt = invite.expiresAt.toDate();
    } else if (invite.expiresAt._seconds !== undefined) {
      expiresAt = new Date(invite.expiresAt._seconds * 1000);
    } else if (invite.expiresAt.seconds !== undefined) {
      expiresAt = new Date(invite.expiresAt.seconds * 1000);
    } else {
      expiresAt = new Date(invite.expiresAt);
    }

    return now > expiresAt;
  } catch (error) {
    // console.error('Error checking expiration:', error);
    return false;
  }
};

/**
 * Get invite status
 */
export const getInviteStatus = (invite: VendorInvite): 'accepted' | 'expired' | 'pending' => {
  if (invite.acceptedAt) return 'accepted';
  if (isInviteExpired(invite)) return 'expired';
  return 'pending';
};

/**
 * Combine invites and vendors into a unified list
 */
export const getAllVendors = (
  invites: VendorInvite[],
  vendors: EventMembership[]
): Array<{
  id: string;
  email: string;
  type: 'invite' | 'vendor';
  status: 'pending' | 'accepted' | 'expired' | 'active' | 'disabled';
  createdAt: any;
  expiresAt?: any;
  userId?: string;
  disabled?: boolean;
}> => {
  const allVendors: Array<{
    id: string;
    email: string;
    type: 'invite' | 'vendor';
    status: 'pending' | 'accepted' | 'expired' | 'active' | 'disabled';
    createdAt: any;
    expiresAt?: any;
    userId?: string;
    disabled?: boolean;
  }> = [];

  const vendorEmails = new Set<string>();
  vendors.forEach(vendor => {
    if (vendor.userEmail) {
      vendorEmails.add(vendor.userEmail.toLowerCase());
    }
  });

  invites.forEach(invite => {
    const inviteStatus = getInviteStatus(invite);

    if (inviteStatus === 'accepted') {
      if (!vendorEmails.has(invite.email.toLowerCase())) {
        return;
      }
      return;
    }

    allVendors.push({
      id: invite.id || invite.token,
      email: invite.email,
      type: 'invite',
      status: inviteStatus === 'expired' ? 'expired' : 'pending',
      createdAt: invite.createdAt,
      expiresAt: invite.expiresAt
    });
  });

  vendors.forEach(vendor => {
    const status = vendor.disabled ? 'disabled' : 'active';
    allVendors.push({
      id: vendor.id || `${vendor.eventId}_${vendor.userId}`,
      email: vendor.userEmail || vendor.userId,
      type: 'vendor',
      status,
      createdAt: vendor.createdAt,
      userId: vendor.userId,
      disabled: vendor.disabled
    });
  });

  return allVendors.sort((a, b) => {
    const dateA = a.createdAt?._seconds || a.createdAt?.seconds || 0;
    const dateB = b.createdAt?._seconds || b.createdAt?.seconds || 0;
    return dateB - dateA;
  });
};

