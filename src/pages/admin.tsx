import type { NextPage } from 'next';
import { useAuth } from '@/hooks/useAuth'; // Adjust path if necessary
import { useRouter } from 'next/router';
import { useEffect } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
// Import your Authenticated Layout if you have one
// import AuthenticatedLayout from '@/components/layouts/AuthenticatedLayout';

const AdminPanelPage: NextPage = () => {
  const { user, loading } = useAuth();
  const router = useRouter();

  // Optional: Add role-based access control if needed
  // const { userRole } = useUserRole(); // Example hook

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
    // Optional: Redirect if user is not an admin
    // if (!loading && user && userRole !== 'admin') {
    //   router.push('/dashboard'); // Or show an unauthorized message
    // }
  }, [user, loading, router /*, userRole */]);

  if (loading || !user /* || userRole !== 'admin' */) {
    return <div>Loading...</div>; // Or a spinner / unauthorized component
  }

  return (
    // Wrap with AuthenticatedLayout if desired
    // <AuthenticatedLayout>
    <AppLayout>
      <div>
        <h1>Admin Panel</h1>
        <p>Admin-specific settings and management.</p>
        {/* Add admin components and content */}
      </div>
    </AppLayout>
    // </AuthenticatedLayout>
  );
};

export default AdminPanelPage; 