import { useContext } from 'react';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import DataManagement from '../../components/Dashboard/DataManagement';
import { UserContext } from '../../context/accountContext';
import { useUserAuth } from '../../hooks/useUserAuth';

export default function DataManagementPage() {
  useUserAuth();
  const { user } = useContext(UserContext);

  return (
    <DashboardLayout activeMenu="Data Management">
      <div className="mx-auto max-w-5xl pb-12">
        {user ? <DataManagement key={user._id} /> : (
          <p role="status" className="theme-muted p-6">Loading your settings...</p>
        )}
      </div>
    </DashboardLayout>
  );
}
