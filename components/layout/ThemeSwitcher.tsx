import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { SunIcon, MoonIcon } from '../ui/Icon';

const ThemeSwitcher: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 text-gray-400 rounded-full hover:text-cyan-300 hover:bg-gray-700/50 transition-colors"
      aria-label={`Switch to ${theme === 'cyberpunk' ? 'high contrast' : 'cyberpunk'} theme`}
    >
      {theme === 'cyberpunk' ? (
        <SunIcon className="h-6 w-6" />
      ) : (
        <MoonIcon className="h-6 w-6" />
      )}
    </button>
  );
};

export default ThemeSwitcher;
