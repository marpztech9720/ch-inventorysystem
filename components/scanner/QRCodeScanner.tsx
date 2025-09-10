import React, { useState } from 'react';
import QrScanner from 'react-qr-scanner';
import { XCircleIcon } from '../ui/Icon';

interface QRCodeScannerProps {
    onScan: (data: string) => void;
    onClose: () => void;
}

const QRCodeScanner: React.FC<QRCodeScannerProps> = ({ onScan, onClose }) => {
    const [error, setError] = useState<string | null>(null);

    const handleScan = (data: { text: string } | null) => {
        if (data) {
            onScan(data.text);
        }
    };

    const handleError = (err: any) => {
        console.error(err);
        setError('Could not access camera or an error occurred during scanning. Please ensure you have given camera permissions.');
    };

    return (
        <div role="dialog" aria-modal="true" className="fixed inset-0 bg-black bg-opacity-90 flex flex-col items-center justify-center z-50 animate-fadeIn p-4">
            <div className="relative w-full max-w-2xl aspect-square bg-gray-900 rounded-lg shadow-[0_0_30px_rgba(0,255,255,0.5)] flex items-center justify-center overflow-hidden">
                <QrScanner
                    delay={300}
                    onError={handleError}
                    onScan={handleScan}
                    style={{ width: '100%', height: '100%' }}
                    constraints={{
                        video: { facingMode: 'environment' }
                    }}
                />
                
                {/* Overlay with scanning animation */}
                <div className="absolute inset-0 pointer-events-none border-4 border-cyan-400/50 rounded-lg">
                    <div className="absolute top-1/2 left-0 w-full h-1 bg-cyan-400 opacity-70 animate-scan-line"></div>
                </div>

                <style>{`
                    @keyframes scan-line-anim {
                        0% { transform: translateY(-150px); }
                        100% { transform: translateY(150px); }
                    }
                    .animate-scan-line {
                        animation: scan-line-anim 2s infinite alternate ease-in-out;
                    }
                `}</style>

                {error && (
                    <div className="absolute bottom-4 left-4 right-4 p-3 bg-red-800/80 text-white text-center rounded-md">
                        {error}
                    </div>
                )}
                
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-white hover:text-cyan-300 transition-colors z-20"
                    aria-label="Close scanner"
                >
                    <XCircleIcon className="w-10 h-10" />
                </button>
            </div>
            <p className="mt-4 text-lg text-gray-300">Point your camera at a barcode</p>
        </div>
    );
};

export default QRCodeScanner;
