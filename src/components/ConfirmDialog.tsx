import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen, title = 'Konfirmasi', message, confirmLabel = 'Ya, Hapus', cancelLabel = 'Batal',
  danger = true, onConfirm, onCancel,
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[#10141D]/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-[#151A24] rounded-xl shadow-xl w-full max-w-md p-6 border border-[#2A3344]">
        <div className="flex items-start space-x-3 mb-4">
          <div className={`p-2 rounded-lg ${danger ? 'bg-red-900/30 text-red-400' : 'bg-primary-900/30 text-primary-400'}`}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#F3F6FC]">{title}</h3>
            <p className="text-sm text-[#A5B0C3] mt-1">{message}</p>
          </div>
        </div>
        <div className="flex justify-end space-x-3">
          <button onClick={onCancel} className="px-4 py-2 text-sm font-medium text-[#F3F6FC] bg-[#10141D] rounded-lg hover:bg-slate-700 border border-[#2A3344] transition-colors">
            {cancelLabel}
          </button>
          <button onClick={onConfirm} className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-primary-600 hover:bg-primary-700'}`}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
