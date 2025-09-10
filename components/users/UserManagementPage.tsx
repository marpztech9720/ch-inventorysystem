import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { User, Role, Permission } from '../../types';
import { Card, Button, Modal, Input, Select } from '../ui/common';
import { PencilIcon, TrashIcon, EyeIcon, EyeSlashIcon, UserCircleIcon, ChevronDownIcon, AdjustmentsHorizontalIcon } from '../ui/Icon';
import { useAuth } from '../../contexts/AuthContext';
import { ROLES, DEFAULT_ROLE_PERMISSIONS } from '../../constants';
import PermissionsManagerModal from './PermissionsManagerModal';

// --- Unified User Profile Modal with Expandable History ---
const UserProfileModal: React.FC<{ isOpen: boolean; onClose: () => void; user: User | null; }> = ({ isOpen, onClose, user }) => {
    const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);

    useEffect(() => {
        // Reset expansion when modal opens for a new user or is closed
        if (!isOpen) {
            setTimeout(() => setIsHistoryExpanded(false), 300); // Delay reset to allow for closing animation
        }
    }, [isOpen]);

    if (!isOpen || !user) return null;

    const sortedHistory = user.loginHistory ? [...user.loginHistory].reverse() : [];

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="User Profile">
            <div className="flex flex-col items-center space-y-4">
                <div className="relative w-24 h-24 rounded-full bg-gray-700 border-2 border-cyan-400 flex items-center justify-center">
                    {user.profilePicture ? (
                        <img src={user.profilePicture} alt="Profile" className="w-full h-full object-cover rounded-full" />
                    ) : (
                        <span className="text-4xl font-bold text-cyan-300">{user.username.charAt(0).toUpperCase()}</span>
                    )}
                </div>
                <div className="text-center">
                    <h3 className="text-xl font-bold text-white">{user.username}</h3>
                    <p className="text-cyan-300">{user.role}</p>
                </div>

                {/* Expandable Login History Section */}
                <div className="w-full pt-4 mt-2 border-t border-gray-700">
                    <button
                        className="flex justify-between items-center w-full text-left font-semibold text-cyan-300 hover:text-white transition"
                        onClick={() => setIsHistoryExpanded(!isHistoryExpanded)}
                        aria-expanded={isHistoryExpanded}
                        aria-controls={`login-history-${user.id}`}
                    >
                        <span>Login History ({sortedHistory.length})</span>
                        <ChevronDownIcon className={`w-5 h-5 transition-transform duration-300 ${isHistoryExpanded ? 'rotate-180' : ''}`} />
                    </button>
                    <div id={`login-history-${user.id}`} className={`overflow-hidden transition-[max-height] duration-300 ease-in-out ${isHistoryExpanded ? 'max-h-60' : 'max-h-0'}`}>
                        <div className="mt-2 pr-2 overflow-y-auto">
                            {sortedHistory.length > 0 ? (
                                <ul className="space-y-2 text-sm">
                                    {sortedHistory.map((entry, index) => (
                                        <li key={index} className="flex justify-between p-2 bg-gray-900/50 rounded-md">
                                            <span className="text-gray-300">{new Date(entry.timestamp).toLocaleString()}</span>
                                            <span className="font-mono text-cyan-300">{entry.sourceIp}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-gray-500 text-center py-4">No login history recorded.</p>
                            )}
                        </div>
                    </div>
                </div>

                <Button variant="secondary" onClick={onClose} className="w-full mt-2">Close</Button>
            </div>
        </Modal>
    );
};


// --- User Editor Modal ---
interface UserEditorModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (user: User) => Promise<{ success: boolean; message: string; }>;
    userToEdit: User | null;
    rolePermissions: Record<Role, Permission[]>;
}

const UserEditorModal: React.FC<UserEditorModalProps> = ({ isOpen, onClose, onSave, userToEdit, rolePermissions }) => {
    const [formData, setFormData] = useState<Partial<User>>({});
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const isNewUser = !userToEdit;

    useEffect(() => {
        if (isOpen) {
            setFormData(userToEdit || { username: '', role: Role.SALES_STAFF });
            setPassword('');
            setConfirmPassword('');
            setError('');
        }
    }, [isOpen, userToEdit]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (isNewUser) {
            if (!password || password !== confirmPassword) {
                setError('Passwords do not match.');
                return;
            }
            if (password.length < 8) {
                setError('Password must be at least 8 characters long.');
                return;
            }
        }
        
        setLoading(true);
        const userToSubmit = { ...formData, password, permissions: [] };

        const result = await onSave(userToSubmit as User);
        setLoading(false);
        
        if (result.success) {
            onClose();
        } else {
            setError(result.message);
        }
    };
    
    const permissionsForSelectedRole = formData.role ? rolePermissions[formData.role] : [];

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={isNewUser ? 'Add New User' : 'Edit User'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                    label="Username"
                    name="username"
                    value={formData.username || ''}
                    onChange={handleChange}
                    required
                />
                <Select
                    label="Role"
                    name="role"
                    value={formData.role || ''}
                    onChange={handleChange}
                    required
                >
                    {ROLES.map(role => <option key={role} value={role}>{role}</option>)}
                </Select>

                {/* Dynamically display permissions for the selected role */}
                <div className={`transition-all duration-500 ease-in-out overflow-hidden ${formData.role ? 'max-h-64 mt-4 opacity-100' : 'max-h-0 mt-0 opacity-0'}`}>
                    {permissionsForSelectedRole && permissionsForSelectedRole.length > 0 ? (
                        <div className="p-4 bg-gray-800/70 rounded-lg border-2 border-cyan-500/30">
                            <h4 className="font-semibold text-cyan-300 mb-3 tracking-wider">Permissions Granted:</h4>
                            <ul className="space-y-2 text-sm text-gray-200 max-h-36 overflow-y-auto pr-2">
                                {permissionsForSelectedRole.map(permission => (
                                    <li key={permission} className="flex items-start">
                                        <span className="text-cyan-400 font-bold mr-2 mt-1 shrink-0">&gt;</span>
                                        <span>{permission}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : (
                         <div className="p-4 bg-gray-800/70 rounded-lg border-2 border-gray-600/50">
                            <p className="text-center text-gray-400">No permissions assigned to this role.</p>
                        </div>
                    )}
                </div>


                {isNewUser && (
                    <>
                        <Input
                            label="Password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                        <Input
                            label="Confirm Password"
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />
                    </>
                )}

                {error && <p className="text-red-400 text-sm text-center">{error}</p>}

                <div className="flex justify-end gap-4 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
                    <Button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save User'}</Button>
                </div>
            </form>
        </Modal>
    );
};


// --- Main User Management Page ---
const UserManagementPage: React.FC = () => {
    const { user: currentUser } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
    const [userToDelete, setUserToDelete] = useState<User | null>(null);
    const [apiMessage, setApiMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [userForProfile, setUserForProfile] = useState<User | null>(null);
    
    // State for permissions management
    const [isPermissionsModalOpen, setIsPermissionsModalOpen] = useState(false);
    const [rolePermissions, setRolePermissions] = useState<Record<Role, Permission[]>>({} as Record<Role, Permission[]>);


    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [usersData, permissionsData] = await Promise.all([
                api.fetchUsers(),
                api.fetchRolePermissions()
            ]);
            setUsers(usersData);
            setRolePermissions(permissionsData);
        } catch (e) {
            setError('Failed to fetch user data.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);
    
    const showApiMessage = (text: string, type: 'success' | 'error') => {
        setApiMessage({ text, type });
        setTimeout(() => setApiMessage(null), 3000);
    };

    const handleAddUser = () => {
        setSelectedUser(null);
        setIsEditorOpen(true);
    };

    const handleEditUser = (user: User) => {
        setSelectedUser(user);
        setIsEditorOpen(true);
    };

    const handleSaveUser = async (userToSave: User) => {
        if (!currentUser) return { success: false, message: 'Authentication error. Please log in again.' };

        const result = userToSave.id
            ? await api.updateUser(userToSave, currentUser)
            : await api.addUser(userToSave, currentUser);

        if (result.success) {
            showApiMessage(result.message, 'success');
            fetchData();
        }
        return result;
    };
    
    const handleUpdatePermissions = async (role: Role, permissions: Permission[]) => {
        const result = await api.updateRolePermissions(role, permissions);
        if (result.success) {
            showApiMessage(result.message, 'success');
            // Refetch all data to ensure consistency across the page
            await fetchData(); 
        } else {
            showApiMessage(result.message, 'error');
        }
        return result;
    };

    const openDeleteConfirm = (user: User) => {
        setUserToDelete(user);
        setIsDeleteConfirmOpen(true);
    };

    const handleDeleteUser = async () => {
        if (!userToDelete || !currentUser) return;

        if (currentUser.id === userToDelete.id) {
            showApiMessage('You cannot delete your own account.', 'error');
            setIsDeleteConfirmOpen(false);
            return;
        }

        const result = await api.deleteUser(userToDelete.id, currentUser);
        showApiMessage(result.message, result.success ? 'success' : 'error');
        setIsDeleteConfirmOpen(false);
        setUserToDelete(null);
        if (result.success) {
            fetchData();
        }
    };

    const togglePasswordVisibility = (userId: string) => {
        setVisiblePasswords(prev => {
            const newSet = new Set(prev);
            if (newSet.has(userId)) {
                newSet.delete(userId);
            } else {
                newSet.add(userId);
            }
            return newSet;
        });
    };

    const handleViewProfile = (user: User) => {
        setUserForProfile(user);
        setIsProfileModalOpen(true);
    };

    if (loading) return <div className="text-center text-cyan-300">Loading User Data...</div>;
    if (error) return <div className="text-center text-red-400">{error}</div>;

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-cyan-300 tracking-wider">User Management</h1>
                <div className="flex items-center gap-4">
                    <Button onClick={() => setIsPermissionsModalOpen(true)} variant="secondary">
                         <AdjustmentsHorizontalIcon className="w-5 h-5 mr-2" />
                        Manage Permissions
                    </Button>
                    <Button onClick={handleAddUser}>Add New User</Button>
                </div>
            </div>
            
            {apiMessage && (
                 <div className={`p-3 rounded-md text-center mb-4 ${apiMessage.type === 'success' ? 'bg-green-500/30 text-green-300' : 'bg-red-500/30 text-red-300'}`}>
                    {apiMessage.text}
                </div>
            )}

            <Card>
                <div className="overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="border-b-2 border-cyan-500/30">
                            <tr>
                                <th className="py-3 px-4 text-left text-cyan-300">Username</th>
                                <th className="py-3 px-4 text-left text-cyan-300">Role</th>
                                <th className="py-3 px-4 text-left text-cyan-300">Password</th>
                                <th className="py-3 px-4 text-center text-cyan-300">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(user => (
                                <tr key={user.id} className="border-b border-gray-700/50 hover:bg-gray-700/50">
                                    <td className="py-3 px-4 font-medium">{user.username}</td>
                                    <td className="py-3 px-4">
                                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-cyan-900 text-cyan-200">
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4">
                                        <div className="flex items-center gap-2 font-mono text-sm">
                                            <span className="flex-grow">
                                                {visiblePasswords.has(user.id) ? user.password : '••••••••'}
                                            </span>
                                            <button
                                                onClick={() => togglePasswordVisibility(user.id)}
                                                className="text-gray-400 hover:text-cyan-300 transition-colors"
                                                title={visiblePasswords.has(user.id) ? "Hide password" : "Show password"}
                                            >
                                                {visiblePasswords.has(user.id) 
                                                    ? <EyeSlashIcon className="w-5 h-5" /> 
                                                    : <EyeIcon className="w-5 h-5" />
                                                }
                                            </button>
                                        </div>
                                    </td>
                                    <td className="py-3 px-4">
                                        <div className="flex justify-center items-center gap-4">
                                            <button onClick={() => handleViewProfile(user)} className="text-gray-400 hover:text-cyan-300" title="View Profile">
                                                <UserCircleIcon className="w-5 h-5" />
                                            </button>
                                            <button onClick={() => handleEditUser(user)} className="text-gray-400 hover:text-cyan-300" title="Edit User">
                                                <PencilIcon className="w-5 h-5" />
                                            </button>
                                            <button 
                                                onClick={() => openDeleteConfirm(user)} 
                                                className="text-gray-400 hover:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed" 
                                                title={currentUser?.id === user.id ? "Cannot delete yourself" : "Delete User"}
                                                disabled={currentUser?.id === user.id}
                                            >
                                                <TrashIcon className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            <UserEditorModal
                isOpen={isEditorOpen}
                onClose={() => setIsEditorOpen(false)}
                onSave={handleSaveUser}
                userToEdit={selectedUser}
                rolePermissions={rolePermissions}
            />

            <PermissionsManagerModal
                isOpen={isPermissionsModalOpen}
                onClose={() => setIsPermissionsModalOpen(false)}
                onSave={handleUpdatePermissions}
                currentPermissions={rolePermissions}
            />

            <UserProfileModal
                isOpen={isProfileModalOpen}
                onClose={() => setIsProfileModalOpen(false)}
                user={userForProfile}
            />
            
            <Modal isOpen={isDeleteConfirmOpen} onClose={() => setIsDeleteConfirmOpen(false)} title="Confirm Deletion">
                <div className="text-center">
                    <p className="mb-4">Are you sure you want to delete the user <strong className="text-cyan-300">{userToDelete?.username}</strong>? This action cannot be undone.</p>
                    <div className="flex justify-center gap-4">
                        <Button variant="secondary" onClick={() => setIsDeleteConfirmOpen(false)}>Cancel</Button>
                        <Button variant="danger" onClick={handleDeleteUser}>Delete User</Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default UserManagementPage;