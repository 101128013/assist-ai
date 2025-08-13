
import React from 'react';
import type { ChatSession } from '../types';
import { SparklesIcon } from './icons/SparklesIcon';
import { ChevronRightIcon } from './icons/ChevronRightIcon';

interface ReviewOutputProps {
  sessions: ChatSession[];
  onSessionSelect: (index: number) => void;
  isLoading: boolean;
  error: string | null;
}

export const ReviewOutput: React.FC<ReviewOutputProps> = ({ sessions, onSessionSelect, isLoading, error }) => {
  
  const InitialState = () => (
    <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 p-4">
      <SparklesIcon className="w-16 h-16 mb-4 text-gray-600" />
      <h2 className="text-xl font-semibold text-gray-400">Ready for Review</h2>
      <p className="max-w-md">Add files or links (like a GitHub repo) to the input panel, then click "Review Code" to start the AI analysis.</p>
    </div>
  );

  const LoadingState = () => (
    <div className="flex flex-col items-center justify-center h-full text-center text-gray-400">
        <svg className="animate-spin h-12 w-12 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <p className="mt-4 text-lg">AI is analyzing... hang tight!</p>
    </div>
  );

  const TopicSelector = () => (
    <div>
        <h2 className="text-2xl font-bold text-white mb-2">Analysis Complete</h2>
        <p className="text-gray-400 mb-6">I've analyzed the code and prepared a few topics for discussion. Select one to begin a chat.</p>
        <div className="space-y-3">
            {sessions.map((session, index) => (
                <button
                    key={index}
                    onClick={() => onSessionSelect(index)}
                    className="w-full text-left p-4 bg-gray-800 hover:bg-gray-700/50 rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all duration-200 flex items-center justify-between group"
                >
                    <div>
                        <h3 className="font-semibold text-white">{session.title}</h3>
                        <p className="text-sm text-gray-400 mt-1">{session.summary}</p>
                    </div>
                    <ChevronRightIcon className="w-5 h-5 text-gray-500 group-hover:text-indigo-400 transition-colors" />
                </button>
            ))}
        </div>
    </div>
  );

  return (
    <div className="bg-gray-800 rounded-lg shadow-lg border border-gray-700 overflow-y-auto h-full">
      <div className="p-6 h-full">
        {isLoading ? (
          <LoadingState />
        ) : error ? (
          <div className="text-red-400 bg-red-900/50 p-4 rounded-lg h-full flex items-center justify-center whitespace-pre-wrap">{error}</div>
        ) : sessions.length > 0 ? (
          <TopicSelector />
        ) : (
          <InitialState />
        )}
      </div>
    </div>
  );
};
