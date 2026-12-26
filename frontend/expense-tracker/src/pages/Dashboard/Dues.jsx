import DashboardLayout from '../../components/layouts/DashboardLayout';
import DuePanel from '../../components/Dashboard/DuePanel';
import { useUserAuth } from '../../hooks/useUserAuth';

export default function Dues(){
  useUserAuth();
  return <DashboardLayout activeMenu="Due Reminders"><DuePanel /></DashboardLayout>;
}
