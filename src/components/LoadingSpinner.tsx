import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps { label?: string; full?: boolean; }

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ label = 'Memuat...', full = false }) => (
  <div className={`flex flex-col items-center justify-center ${full ? 'py-16' : 'py-8'} text-gray-500`}>
    <Loader2 className="h-8 w-8 animate-spin text-primary-600 mb-2" />
    <span className="text-sm">{label}</span>
  </div>
);

export default LoadingSpinner;
