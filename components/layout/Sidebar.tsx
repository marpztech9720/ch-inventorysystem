import React, { useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { ALL_NAV_LINKS } from '../../constants';
import { ChevronDoubleLeftIcon } from '../ui/Icon';

const Sidebar: React.FC<{ isCollapsed: boolean; toggleSidebar: () => void; }> = ({ isCollapsed, toggleSidebar }) => {
  const { user, hasPermission } = useAuth();

  const links = useMemo(() => {
    if (!user) return [];
    return ALL_NAV_LINKS
        .filter(link => hasPermission(link.permission))
        .map(({ permission, ...linkData }) => linkData);
  }, [user, hasPermission]);


  if (!user) return null;

  return (
    // Enhanced the main container's shadow for a more prominent neon glow
    <div className={`bg-gray-900/80 backdrop-blur-md border-r-2 border-cyan-500/30 flex flex-col shadow-[5px_0_35px_-5px_rgba(0,255,255,0.4)] transition-all duration-300 ease-in-out z-30 ${isCollapsed ? 'w-20' : 'w-64'}`}>
      <div className="h-20 flex items-center justify-center border-b-2 border-cyan-500/30 shrink-0">
        <h1 
          className="text-2xl font-bold text-cyan-400 tracking-widest hover:text-white hover:scale-105 transition-all duration-300"
          // Added a glowing text-shadow to the logo for a neon effect
          style={{ textShadow: '0 0 8px var(--text-accent)' }}
        >
          {isCollapsed ? (
            'CT'
          ) : (
            <>
              CHROME
              <span className="text-gray-100 hover:text-cyan-300">TECH</span>
            </>
          )}
        </h1>
      </div>
      <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto overflow-x-hidden">
        {links.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            title={isCollapsed ? link.label : ''}
            className={({ isActive }) =>
              // Added relative/overflow-hidden for the pseudo-element and updated active/hover states
              `relative flex items-center p-3 rounded-md text-sm font-medium transition-all duration-300 group transform overflow-hidden ${isCollapsed ? 'justify-center' : ''} ${
                isActive
                  ? 'bg-cyan-900/50 text-cyan-200 shadow-[inset_0_0_10px_rgba(0,255,255,0.4),0_0_15px_rgba(0,255,255,0.4)]'
                  : 'text-gray-300 hover:bg-gray-700/50 hover:text-cyan-300'
              }`
            }
          >
            {/* FIX: Use NavLink's children as a render prop to bring `isActive` into scope. */}
            {({ isActive }) => (
              <>
                {/* Neon indicator bar that appears on hover and is persistent for the active link */}
                <span 
                  className={`absolute left-0 top-0 h-full w-1 bg-cyan-400 shadow-[0_0_8px_#0ff,0_0_12px_#0ff] transform origin-center transition-transform duration-300 ease-out ${
                    isActive ? 'scale-y-100' : 'scale-y-0 group-hover:scale-y-75'
                  }`}
                />
                {/* Added z-10 to ensure icon and text are on top of the indicator */}
                <link.icon className="h-6 w-6 shrink-0 z-10" />
                <span style={{ transition: 'opacity 0.2s 0.1s, max-width 0.3s' }} className={`overflow-hidden whitespace-nowrap z-10 ${isCollapsed ? 'opacity-0 max-w-0' : 'opacity-100 max-w-xs ml-4'}`}>
                  {link.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="px-4 py-4 border-t-2 border-cyan-500/30 shrink-0">
        <button
          onClick={toggleSidebar}
          // Matched button styling with nav links for consistency
          className="relative w-full flex items-center p-3 rounded-md text-gray-400 hover:bg-gray-700/50 hover:text-cyan-300 transition-all duration-300 group overflow-hidden"
        >
           {/* Neon indicator bar for hover */}
           <span className="absolute left-0 top-0 h-full w-1 bg-cyan-400 shadow-[0_0_8px_#0ff] transform origin-center transition-transform duration-300 ease-out scale-y-0 group-hover:scale-y-75" />
          <ChevronDoubleLeftIcon className={`w-6 h-6 shrink-0 transition-transform duration-300 z-10 ${isCollapsed ? 'rotate-180' : ''}`} />
          <span style={{ transition: 'opacity 0.2s 0.1s, max-width 0.3s' }} className={`overflow-hidden whitespace-nowrap z-10 ${isCollapsed ? 'opacity-0 max-w-0' : 'opacity-100 max-w-xs ml-3'}`}>
            <span className="font-semibold text-sm">Collapse</span>
          </span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;