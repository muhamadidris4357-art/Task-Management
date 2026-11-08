import React from 'react';
import { X } from 'lucide-react';
import { cn } from '../lib/cn';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClass = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl' };

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, size = 'md' }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[#10141D]/60 backdrop-blur-sm" onClick={onClose} />
      <div className={cn('relative bg-[#151A24] rounded-xl shadow-xl w-full border border-[#2A3344]', sizeClass[size], 'max-h-[90vh] overflow-y-auto')}>
        <div className="flex items-center justify-between p-5 border-b border-[#2A3344]">
          <h2 className="text-lg font-bold text-[#F3F6FC]">{title}</h2>
          <button onClick={onClose} className="p-1 text-[#A5B0C3] hover:text-slate-200 hover:bg-slate-700 rounded transition-colors">
            <X size={20} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};

export default Modal;
