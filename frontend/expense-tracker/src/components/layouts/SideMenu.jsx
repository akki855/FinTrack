import { confirmAction } from '../../components/ConfirmAction';

import React, { useContext } from 'react';
import { SideMenuData } from '../../utils/data';
import { useNavigate } from 'react-router-dom';
import { UserContext } from '../../context/accountContext';
import { LuUserRound } from 'react-icons/lu';

const SideMenu = ({ activeMenu, onMenuClick }) => {
  const { user, clearUser } = useContext(UserContext);
  const navigate = useNavigate();

  const getInitials = (name) => {
    if (!name) return 'U';

    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase();
  };

  const handleClick = (route) => {
    if (route === '/logout') {
      handleLogout();
      return;
    }

    navigate(route);

    if (onMenuClick) {
      onMenuClick();
    }
  };

  const handleLogout = async () => {
  const confirmLogout = await confirmAction('logout', 'You’ll need to sign in again to open your dashboard on this device.');

  if (!confirmLogout) return;

  localStorage.removeItem('token');
  clearUser();
  navigate('/login', { replace: true });
};

  return (
    <div className="w-64 shrink-0">
    <div className="w-64 min-h-full p-5 border-r transition-colors duration-300 min-[1081px]:fixed min-[1081px]:left-0 min-[1081px]:top-[72px] min-[1081px]:bottom-0 min-[1081px]:min-h-0 min-[1081px]:overflow-y-auto min-[1081px]:z-20"
      style={{
        backgroundColor: 'var(--card-bg)',
        borderColor: 'var(--border-color)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Profile Section */}
      <div className="flex flex-col items-center justify-center mb-8 pt-10">

        {user?.profileImageUrl ? (
          <img
            src={user.profileImageUrl}
            alt="Profile"
            className="w-24 h-24 rounded-full object-cover border-4 shadow-md"
            style={{ borderColor: 'var(--border-color)' }}
          />
        ) : (
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center border-4 shadow-md"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            {user?.fullName ? (
              <span className="text-3xl font-bold text-violet-500">
                {getInitials(user.fullName)}
              </span>
            ) : (
              <LuUserRound className="text-4xl text-violet-500" />
            )}
          </div>
        )}

        <h5
          className="font-semibold text-base mt-3 text-center"
          style={{ color: 'var(--text-primary)' }}
        >
          {user?.fullName || 'User'}
        </h5>

        <p
          className="text-xs mt-1"
          style={{ color: 'var(--text-secondary)' }}
        >
          Personal Finance Manager
        </p>
      </div>

      {/* Navigation Menu */}
      <div className="flex flex-col">
        {SideMenuData && SideMenuData.map((item, index) => {
          const isActive = activeMenu === item.label;

          return (
            <button
              key={`menu_${index}`}
              className={`w-full flex items-center gap-4 text-[15px] py-3 px-6 rounded-lg mb-2 transition-all duration-200 ${
                isActive
                  ? 'text-white bg-[#875cf5] shadow-md shadow-violet-500/20'
                  : 'hover:bg-violet-500/10'
              }`}
              style={
                !isActive
                  ? { color: 'var(--text-primary)' }
                  : undefined
              }
              onClick={() => handleClick(item.path)}
            >
              {item.icon && <item.icon className="text-xl" />}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
    </div>
  );
};

export default SideMenu;

