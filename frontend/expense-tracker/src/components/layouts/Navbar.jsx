import NotificationBell from '../Dashboard/NotificationBell';
import FinanceAssistant from '../Dashboard/FinanceAssistant';
import React, { useState } from 'react';
import { HiOutlineMenu, HiOutlineX } from 'react-icons/hi';
import { LuSun, LuMoon, LuWallet } from 'react-icons/lu';
import SideMenu from './SideMenu';
import { useTheme } from '../../context/useTheme';

const Navbar = ({ activeMenu }) => {
  const [openSideMenu, setOpenSideMenu] = useState(false);
  const { theme, toggleTheme } = useTheme();

  return (
    <div
      className="flex items-center justify-between gap-1 sm:gap-5 border-b h-[72px] px-2 sm:px-7 sticky top-0 z-50 transition-colors duration-300"
      style={{
        backgroundColor: 'var(--card-bg)',
        borderColor: 'var(--border-color)',
        color: 'var(--text-primary)',
      }}
    >

      {/* Left Section */}
      <div className="flex items-center gap-2 sm:gap-4">

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="min-[1081px]:hidden"
          onClick={() => setOpenSideMenu(!openSideMenu)}
          aria-label="Toggle menu"
        >
          {openSideMenu ? (
            <HiOutlineX className="text-2xl" />
          ) : (
            <HiOutlineMenu className="text-2xl" />
          )}
        </button>

        {/* FinTrack Logo */}
        <div className="flex items-center gap-1 sm:gap-3">
          <div className="rounded-xl bg-violet-700 p-2.5 text-white">
            <LuWallet size={22} />
          </div>

          <h2 className="max-[365px]:hidden text-base sm:text-xl font-bold">
            Fin
            <span
              className={
                theme === 'dark'
                  ? 'text-violet-300'
                  : 'text-violet-700'
              }
            >
              Track
            </span>
          </h2>
        </div>

      </div>

      {/* Theme Toggle */}
      <div data-fintrack-actions="" className="flex shrink-0 items-center gap-0 sm:gap-2">
        {activeMenu === "Dashboard" && <FinanceAssistant />}
        <NotificationBell />
        <button
        type="button"
        onClick={toggleTheme}
        aria-label="Toggle theme"
        title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        className="p-3 rounded-xl border hover:scale-105 transition-all duration-200"
        style={{
          backgroundColor: 'var(--card-bg)',
          borderColor: 'var(--border-color)',
          color: 'var(--text-primary)',
        }}
      >
        {theme === 'light' ? (
          <LuMoon size={20} />
        ) : (
          <LuSun size={20} />
        )}
      </button>
      </div>

      {/* Mobile Sidebar */}
      {openSideMenu && (
        <>
          <div
            className="fixed inset-x-0 bottom-0 top-[72px] bg-black/50 z-30 min-[1081px]:hidden"
            onClick={() => setOpenSideMenu(false)}
          />

          <div
            className="fixed top-[72px] bottom-0 left-0 shadow-lg z-40 overflow-y-auto min-[1081px]:hidden"
            style={{ backgroundColor: 'var(--card-bg)' }}
          >
            <SideMenu
              activeMenu={activeMenu}
              onMenuClick={() => setOpenSideMenu(false)}
            />
          </div>
        </>
      )}

    </div>
  );
};

export default Navbar;
