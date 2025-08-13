
import React from 'react';
import { CodeIcon } from './icons/CodeIcon';

export const Header: React.FC = () => {
  return (
    <header className="flex items-center gap-4 px-6 py-4 border-b border-gray-700/50 bg-gray-900/50 backdrop-blur-sm">
      <div className="p-2 bg-indigo-600/20 rounded-lg">
        <CodeIcon className="w-6 h-6 text-indigo-400" />
      </div>
      <div>
        <h1 className="text-xl font-bold text-white">Bite AI</h1>
        <p className="text-sm text-gray-400">Interactive AI Code Assistant</p>
      </div>
    </header>
  );
};
