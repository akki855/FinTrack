import {
    LuLayoutDashboard, LuTarget, LuCalendarDays, LuCircleUser, LuDatabase,
    LuHandCoins,
    LuWalletMinimal,
} from 'react-icons/lu';
import { HiLogout } from 'react-icons/hi';

export const SideMenuData = [
    {
        id: "01",
        label: "Dashboard",
        icon: LuLayoutDashboard,
        path: "/dashboard",
    },
    {
        id: "02",
        label: "Income",
        icon: LuWalletMinimal,
        path: "/income",
    },
    {
        id: "03",
        label: "Expense",
        icon: LuHandCoins,
        path: "/expense",
    },
    { id: "budget", label: "Budget", icon: LuTarget, path: "/budget" },
    { id: "dues", label: "Due Reminders", icon: LuCalendarDays, path: "/dues" },
    // { id: "profile", label: "Profile", icon: LuCircleUser, path: "/profile" },
    // { id: "data", label: "Data Management", icon: LuDatabase, path: "/data-management" },

    { id: "data", label: "Data Management", icon: LuDatabase, path: "/data-management" },
{ id: "profile", label: "Profile", icon: LuCircleUser, path: "/profile" },
    {
        id: "06",
        label: "Logout",
        icon: HiLogout,
        path: "/logout",
    },
];
