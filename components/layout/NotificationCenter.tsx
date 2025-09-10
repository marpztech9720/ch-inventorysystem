import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useInventory } from '../../contexts/InventoryContext';
import { Notification } from '../../types';
import { EnvelopeOpenIcon, XCircleIcon, CheckCircleIcon, InformationCircleIcon, ExclamationTriangleIcon } from '../ui/Icon';

interface NotificationCenterProps {
    isOpen: boolean;
    onClose: () => void;
}

const getNotificationAppearance = (type: Notification['type']) => {
    switch (type) {
        case 'success':
            return { Icon: CheckCircleIcon, color: 'text-green-400', bg: 'bg-green-500/10' };
        case 'warning':
            return { Icon: ExclamationTriangleIcon, color: 'text-yellow-400', bg: 'bg-yellow-500/10' };
        case 'error':
            return { Icon: XCircleIcon, color: 'text-red-400', bg: 'bg-red-500/10' };
        case 'info':
        default:
            return { Icon: InformationCircleIcon, color: 'text-cyan-400', bg: 'bg-cyan-500/10' };
    }
};

const NotificationCenter: React.FC<NotificationCenterProps> = ({ isOpen, onClose }) => {
    const { notifications, markAsRead, markAllAsRead, dismissNotification } = useInventory();
    const navigate = useNavigate();

    const handleNotificationClick = (notification: Notification) => {
        if (!notification.read) {
            markAsRead(notification.id);
        }
        if (notification.link) {
            navigate(notification.link);
            onClose();
        }
    };

    if (!isOpen) {
        return null;
    }

    return (
        <div 
            role="dialog"
            aria-label="Notification Center"
            className="absolute top-full right-0 mt-2 w-80 md:w-96 max-h-[80vh] flex flex-col bg-gray-900/90 backdrop-blur-md border-2 border-cyan-500/30 rounded-lg shadow-[0_0_30px_rgba(0,255,255,0.2)] z-50 overflow-hidden"
            style={{ animation: 'fadeInDown 0.3s ease-out forwards' }}
        >
            <div className="flex items-center justify-between p-3 border-b-2 border-cyan-500/30 shrink-0">
                <h3 className="font-bold text-lg text-cyan-300">Notifications</h3>
                <button
                    onClick={markAllAsRead}
                    className="flex items-center gap-2 text-sm text-gray-400 hover:text-cyan-300 transition-colors"
                    title="Mark all as read"
                >
                    <EnvelopeOpenIcon className="w-5 h-5" />
                </button>
            </div>

            {notifications.length === 0 ? (
                <div className="flex-grow flex items-center justify-center p-8">
                    <p className="text-gray-500">No new notifications.</p>
                </div>
            ) : (
                <ul className="flex-grow overflow-y-auto p-2">
                    {notifications.map(notification => {
                        const { Icon, color, bg } = getNotificationAppearance(notification.type);
                        return (
                            <li 
                                key={notification.id}
                                className={`rounded-md mb-2 transition-all duration-300 group relative ${!notification.read ? 'bg-cyan-900/50' : bg}`}
                            >
                                <div
                                    onClick={() => handleNotificationClick(notification)}
                                    className={`p-3 ${notification.link ? 'cursor-pointer' : ''}`}
                                >
                                    <div className="flex items-start gap-3">
                                        <Icon className={`w-6 h-6 shrink-0 mt-0.5 ${color}`} />
                                        <div className="flex-grow">
                                            <p className={`text-sm text-gray-200 ${!notification.read ? 'font-semibold' : ''}`}>{notification.message}</p>
                                            <p className="text-xs text-gray-400 mt-1">
                                                {new Date(notification.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                 <button 
                                    onClick={(e) => { e.stopPropagation(); dismissNotification(notification.id); }}
                                    className="absolute top-1 right-1 p-1 text-gray-500 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
                                    title="Dismiss notification"
                                >
                                    <XCircleIcon className="w-5 h-5" />
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
             <style>{`
                @keyframes fadeInDown {
                    from { opacity: 0; transform: translateY(-10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    );
};

export default NotificationCenter;
