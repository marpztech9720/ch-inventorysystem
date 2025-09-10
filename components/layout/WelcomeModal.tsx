
import React, { useState, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Modal, Button } from '../ui/common';
import { CameraIcon } from '../ui/Icon';

const WelcomeModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
  const { user, updateProfilePicture } = useAuth();
  const [preview, setPreview] = useState<string | null>(user?.profilePicture || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    if (preview) {
      updateProfilePicture(preview);
    }
    onClose();
  };
  
  const triggerFileSelect = () => fileInputRef.current?.click();

  if (!user) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Welcome, ${user.username}!`}>
      <div className="text-center">
        <p className="text-gray-300 mb-4">You are logged in as <span className="font-bold text-cyan-300">{user.role}</span>.</p>
        
        <div className="flex flex-col items-center space-y-4">
          <div className="relative w-32 h-32 rounded-full bg-gray-700 border-2 border-cyan-400 flex items-center justify-center">
            {preview ? (
              <img src={preview} alt="Profile preview" className="w-full h-full object-cover rounded-full"/>
            ) : (
              <span className="text-5xl font-bold text-cyan-300">{user.username.charAt(0).toUpperCase()}</span>
            )}
             <button onClick={triggerFileSelect} className="absolute bottom-0 right-0 bg-gray-900 p-2 rounded-full border-2 border-cyan-500 hover:bg-cyan-500 group transition-colors">
               <CameraIcon className="w-5 h-5 text-cyan-400 group-hover:text-gray-900"/>
             </button>
          </div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
          />
          
          <Button onClick={handleSave} className="w-full">
            Continue to Dashboard
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default WelcomeModal;