import React, { useState, useEffect, useMemo } from 'react';
import { Modal, Button, Select } from '../ui/common';
import { Role, Permission } from '../../types';
import { ROLES, ALL_PERMISSIONS } from '../../constants';

interface PermissionsManagerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (role: Role, permissions: Permission[]) => Promise<{ success: boolean; message: string; }>;
    currentPermissions: Record<Role, Permission[]>;
}

const PermissionsManagerModal: React.FC<PermissionsManagerModalProps> = ({ isOpen, onClose, onSave, currentPermissions }) => {
    const [selectedRole, setSelectedRole] = useState<Role>(Role.MANAGER);
    const [editablePermissions, setEditablePermissions] = useState<Set<Permission>>(new Set());
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const isRoleEditable = useMemo(() => {
        return selectedRole !== Role.ADMIN && selectedRole !== Role.ADMINISTRATOR;
    }, [selectedRole]);
    
    useEffect(() => {
        if (isOpen && currentPermissions[selectedRole]) {
            setEditablePermissions(new Set(currentPermissions[selectedRole]));
            setError('');
        }
    }, [isOpen, selectedRole, currentPermissions]);

    const handlePermissionChange = (permission: Permission, isChecked: boolean) => {
        setEditablePermissions(prev => {
            const newSet = new Set(prev);
            if (isChecked) {
                newSet.add(permission);
            } else {
                newSet.delete(permission);
            }
            return newSet;
        });
    };

    const handleSave = async () => {
        if (!isRoleEditable) return;
        setLoading(true);
        setError('');
        const result = await onSave(selectedRole, Array.from(editablePermissions));
        setLoading(false);
        if (result.success) {
            onClose();
        } else {
            setError(result.message);
        }
    };
    
    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Manage Role Permissions">
            <div className="space-y-4">
                <Select
                    label="Select Role to Edit"
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as Role)}
                >
                    {ROLES.map(role => <option key={role} value={role}>{role}</option>)}
                </Select>
                
                {!isRoleEditable && (
                    <div className="p-3 text-center text-yellow-300 bg-yellow-900/50 rounded-md text-sm">
                        The permissions for Admin and Administrator roles cannot be modified.
                    </div>
                )}

                <div className="space-y-4 max-h-80 overflow-y-auto pr-2 border-t border-b border-gray-700 py-4">
                    {ALL_PERMISSIONS.map(category => (
                        <div key={category.category}>
                            <h4 className="font-semibold text-cyan-300 mb-2">{category.category}</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                                {category.permissions.map(permission => (
                                    <label key={permission} className="flex items-center cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={editablePermissions.has(permission)}
                                            onChange={(e) => handlePermissionChange(permission, e.target.checked)}
                                            disabled={!isRoleEditable || loading}
                                            className="h-4 w-4 rounded bg-gray-700 border-gray-500 text-cyan-500 focus:ring-cyan-500 disabled:opacity-50"
                                        />
                                        <span className={`ml-3 text-sm ${!isRoleEditable ? 'text-gray-500' : 'text-gray-200'}`}>
                                            {permission}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                {error && <p className="text-red-400 text-sm text-center">{error}</p>}

                <div className="flex justify-end gap-4 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
                    <Button type="button" onClick={handleSave} disabled={loading || !isRoleEditable}>
                        {loading ? 'Saving...' : 'Save Changes'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

export default PermissionsManagerModal;