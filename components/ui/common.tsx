import React, { ReactNode, useEffect, useState } from 'react';
import { Notification } from '../../types';
import { ExclamationTriangleIcon } from './Icon';

// --- Button ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
}
export const Button: React.FC<ButtonProps> = ({ children, className, variant = 'primary', ...props }) => {
  const baseStyle = 'relative px-4 py-2 font-bold rounded-md transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 border-2 border-transparent overflow-hidden';
  
  const variantStyles = {
    primary: 'bg-cyan-500 text-gray-900 hover:bg-cyan-400 focus:ring-cyan-500 shadow-[0_0_10px_rgba(0,255,255,0.5)] hover:shadow-[0_0_20px_rgba(0,255,255,0.8)] hover:border-cyan-300',
    secondary: 'bg-gray-700 text-cyan-300 border border-cyan-500 hover:bg-gray-600 focus:ring-cyan-500 hover:shadow-[0_0_10px_rgba(0,255,255,0.3)]',
    danger: 'bg-red-600 text-white hover:bg-red-500 focus:ring-red-600 shadow-[0_0_10px_rgba(255,0,0,0.5)] hover:shadow-[0_0_15px_rgba(255,0,0,0.8)]',
  };

  return (
    <button className={`${baseStyle} ${variantStyles[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

// --- Input ---
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
}
export const Input: React.FC<InputProps> = ({ label, id, className, ...props }) => (
    <div className="w-full">
        {label && <label htmlFor={id} className="block text-sm font-medium text-cyan-300 mb-1">{label}</label>}
        <input
            id={id}
            className={`w-full bg-gray-800 border-2 border-gray-600 rounded-md p-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all duration-300 focus:shadow-[0_0_10px_rgba(0,255,255,0.3)] ${className}`}
            {...props}
        />
    </div>
);

// --- Select ---
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    children: ReactNode;
}
export const Select: React.FC<SelectProps> = ({ label, id, className, children, ...props }) => (
    <div className="w-full">
        {label && <label htmlFor={id} className="block text-sm font-medium text-cyan-300 mb-1">{label}</label>}
        <select
            id={id}
            className={`w-full bg-gray-800 border-2 border-gray-600 rounded-md p-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all duration-300 appearance-none focus:shadow-[0_0_10px_rgba(0,255,255,0.3)] ${className}`}
            {...props}
        >
            {children}
        </select>
    </div>
);

// --- Modal ---
interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
}
export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 backdrop-blur-sm">
            <div className="bg-gray-900/80 border-2 border-cyan-500 rounded-lg shadow-[0_0_30px_rgba(0,255,255,0.5)] p-6 w-full max-w-md m-4 backdrop-blur-lg">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-cyan-300 uppercase tracking-widest">{title}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl">&times;</button>
                </div>
                <div>{children}</div>
            </div>
        </div>
    );
};

// --- Card ---
export const Card: React.FC<{ children: ReactNode; className?: string }> = ({ children, className = '' }) => {
  return (
    <div className={`bg-gray-800/60 border border-cyan-500/20 p-6 rounded-lg shadow-[0_0_15px_rgba(0,255,255,0.1),inset_0_0_10px_rgba(0,255,255,0.05)] backdrop-blur-sm ${className}`}>
      {children}
    </div>
  );
};

// --- Toast ---
const toastIcons: { [key in Notification['type']]?: JSX.Element } = {
  warning: <ExclamationTriangleIcon className="h-6 w-6 text-yellow-300" />,
};
const toastStyles: { [key in Notification['type']]: string } = {
    warning: 'bg-yellow-600/80 border-yellow-500 shadow-[0_0_15px_rgba(255,255,0,0.4)]',
    success: 'bg-green-600/80 border-green-500 shadow-[0_0_15px_rgba(0,255,0,0.4)]',
    error: 'bg-red-600/80 border-red-500 shadow-[0_0_15px_rgba(255,0,0,0.4)]',
    info: 'bg-cyan-600/80 border-cyan-500 shadow-[0_0_15px_rgba(0,255,255,0.4)]',
};
interface ToastProps {
  notification: Notification;
  onClose: (id: string) => void;
}
export const Toast: React.FC<ToastProps> = ({ notification, onClose }) => {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        setVisible(true);
        const timer = setTimeout(() => {
            handleClose();
        }, 5000);
        return () => clearTimeout(timer);
    }, []);

    const handleClose = () => {
        setVisible(false);
        setTimeout(() => onClose(notification.id), 300);
    };
    
    const IconComponent = toastIcons[notification.type];
    const style = toastStyles[notification.type];

    return (
        <div role="alert" aria-live="assertive" className={`flex items-start w-full max-w-sm p-4 my-2 rounded-lg backdrop-blur-md border transition-all duration-300 ${style} ${visible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}`}>
            {IconComponent && <div className="flex-shrink-0">{IconComponent}</div>}
            <div className={`flex-1 ${IconComponent ? 'ml-3' : ''}`}>
                <p className="text-sm font-medium text-white">{notification.message}</p>
            </div>
             <div className="ml-4 flex-shrink-0 flex">
                <button onClick={handleClose} className="inline-flex text-white rounded-md p-1 hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white">
                    <span className="sr-only">Close</span>
                     <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                </button>
            </div>
        </div>
    );
};