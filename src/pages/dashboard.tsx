import type { NextPage } from 'next';
import { useAuth } from '@/hooks/useAuth'; // Assuming you have an auth hook
import { useRouter } from 'next/router';
import { useEffect } from 'react';
import AppLayout from '@/components/layouts/AppLayout'; // 1. Import AppLayout

const Dashboard: NextPage = () => {
  const { user, loading } = useAuth(); // Use your auth hook
  const router = useRouter();

  useEffect(() => {
    // Redirect to login if not authenticated and not loading
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  // Optional: Show loading state or null while checking auth
  if (loading || !user) {
    return <div>Loading...</div>; // Or return null, or a spinner component
  }

  // Render dashboard content only if authenticated
  return (
    <AppLayout> {/* 2. Wrap the page content */}
      <div>
        <h1>Dashboard</h1>
        <p>Welcome, {user.email}!</p>
        {/* Add your dashboard components and content here */}
        {/* Example: Button to logout */}
        {/* <button onClick={handleLogout}>Logout</button> */}
      </div>
    </AppLayout>
  );
};

export default Dashboard; 