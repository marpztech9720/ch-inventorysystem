import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import useClock from '../../hooks/useClock';
import { PowerIcon, Bars3Icon, BellIcon } from '../ui/Icon';
import { useInventory } from '../../contexts/InventoryContext';
import NotificationCenter from './NotificationCenter';
import ThemeSwitcher from './ThemeSwitcher';

const TopBar: React.FC<{ toggleSidebar: () => void; }> = ({ toggleSidebar }) => {
  const { user, logout } = useAuth();
  const { notifications } = useInventory();
  const currentTime = useClock();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  const unreadCount = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);

  const toggleNotifications = () => {
    setIsNotificationsOpen(prev => !prev);
  };
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="h-20 bg-gray-900/50 backdrop-blur-sm border-b-2 border-cyan-500/30 flex items-center justify-between px-6 shrink-0 z-40">
      <div className="flex items-center">
        <button 
          onClick={toggleSidebar}
          className="mr-4 p-2 rounded-md text-gray-400 hover:bg-gray-700/50 hover:text-cyan-300 transition-colors"
          aria-label="Toggle sidebar"
        >
          <Bars3Icon className="h-6 w-6" />
        </button>
        <div className="flex items-center">
            <div className="w-12 h-12 rounded-full bg-cyan-500/20 flex items-center justify-center mr-4 border-2 border-cyan-400">
               {user?.profilePicture ? (
                 <img src={user.profilePicture} alt="Profile" className="w-full h-full rounded-full object-cover" />
               ) : (
                 <span className="text-xl font-bold text-cyan-300">{user?.username.charAt(0).toUpperCase()}</span>
               )}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">{user?.username}</h2>
              <p className="text-sm text-cyan-400">{user?.role}</p>
            </div>
        </div>
      </div>
      <div className="flex items-center space-x-4">
        <div className="hidden md:block text-lg font-mono text-cyan-300 bg-gray-800 px-4 py-2 rounded-md border border-gray-700">
          {currentTime}
        </div>
        
        <ThemeSwitcher />

        <div ref={notificationRef} className="relative">
          <button
            onClick={toggleNotifications}
            className="p-2 text-gray-400 rounded-full hover:text-cyan-300 hover:bg-gray-700/50 transition-colors"
            aria-label={`View notifications (${unreadCount} unread)`}
          >
            <BellIcon className="h-6 w-6" />
            {unreadCount > 0 && (
              <span className="absolute top-0 right-0 block h-5 w-5 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center transform translate-x-1/2 -translate-y-1/2 ring-2 ring-gray-900">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          <NotificationCenter isOpen={isNotificationsOpen} onClose={() => setIsNotificationsOpen(false)} />
        </div>

        <button
          onClick={logout}
          className="flex items-center px-4 py-2 bg-red-600/80 hover:bg-red-500 rounded-md text-white font-semibold transition-all duration-300 shadow-[0_0_10px_rgba(255,0,0,0.5)] hover:shadow-[0_0_15px_rgba(255,0,0,0.8)]"
        >
          <PowerIcon className="h-5 w-5 mr-2" />
          Logout
        </button>
      </div>
    </header>
  );
};

export default TopBar;