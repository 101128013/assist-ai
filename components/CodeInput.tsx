
import React, { useRef, useState } from 'react';
import type { CodeFile } from '../types';
import { UploadIcon } from './icons/UploadIcon';
import { FileCodeIcon } from './icons/FileCodeIcon';
import { XCircleIcon } from './icons/XCircleIcon';
import { LinkIcon } from './icons/LinkIcon';

interface CodeInputProps {
  files: CodeFile[];
  onFilesChange: (files: FileList) => void;
  onFileRemove: (fileName: string) => void;
  links: string[];
  onLinkAdd: (url: string) => void;
  onLinkRemove: (url: string) => void;
  customPrompt: string;
  onCustomPromptChange: (prompt: string) => void;
  isLoading: boolean;
}

export const CodeInput: React.FC<CodeInputProps> = ({
  files,
  onFilesChange,
  onFileRemove,
  links,
  onLinkAdd,
  onLinkRemove,
  customPrompt,
  onCustomPromptChange,
  isLoading,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [linkInput, setLinkInput] = useState('');

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesChange(e.dataTransfer.files);
      e.dataTransfer.clearData();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      onFilesChange(e.target.files);
       e.target.value = '';
    }
  };

  const handleAddLink = () => {
    if (linkInput.trim()) {
      try {
        // Basic validation for a URL format
        new URL(linkInput);
        onLinkAdd(linkInput.trim());
        setLinkInput('');
      } catch (e) {
        // You could show an error to the user here
        console.error("Invalid URL format");
      }
    }
  };

  return (
    <div className="flex flex-col bg-gray-800 rounded-lg shadow-lg border border-gray-700 h-full overflow-hidden">
        <div className="flex-grow p-4 overflow-y-auto space-y-4">
            {/* File Input Section */}
            <div>
                <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-200
                    ${isDragging ? 'border-indigo-500 bg-indigo-900/20' : 'border-gray-600 hover:border-indigo-500 hover:bg-gray-700/20'}
                    ${isLoading ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileSelect}
                    disabled={isLoading}
                />
                <UploadIcon className="w-10 h-10 text-gray-500 mb-2" />
                <p className="text-gray-400">
                    <span className="font-semibold text-indigo-400">Click to upload</span> or drag and drop files
                </p>
                <p className="text-xs text-gray-500 mt-1">Add one or more source code files</p>
                </div>
                {files.length > 0 && (
                <div className="mt-4">
                    <h3 className="text-sm font-semibold text-gray-300 mb-2">Files for Review ({files.length})</h3>
                    <ul className="space-y-2 max-h-32 overflow-y-auto pr-2 -mr-2">
                        {files.map(file => (
                            <li key={file.name} className="flex items-center justify-between p-2 bg-gray-700/50 rounded-md">
                                <div className="flex items-center gap-2 overflow-hidden">
                                <FileCodeIcon className="w-5 h-5 text-gray-400 flex-shrink-0"/>
                                <span className="text-sm text-gray-300 truncate" title={file.name}>{file.name}</span>
                                </div>
                                <button onClick={() => onFileRemove(file.name)} disabled={isLoading} className="p-1 rounded-full text-gray-500 hover:text-red-400 hover:bg-gray-600 disabled:opacity-50" aria-label={`Remove ${file.name}`}>
                                    <XCircleIcon className="w-5 h-5" />
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
                )}
            </div>

            {/* Link Input Section */}
            <div>
                <label htmlFor="link-input" className="block text-sm font-medium text-gray-300 mb-2">
                  Add Contextual Links
                </label>
                <div className="flex gap-2">
                    <input
                        id="link-input"
                        type="url"
                        value={linkInput}
                        onChange={(e) => setLinkInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddLink()}
                        placeholder="e.g., https://github.com/user/repo"
                        disabled={isLoading}
                        className="w-full flex-grow p-2 text-sm text-gray-200 bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button onClick={handleAddLink} disabled={isLoading || !linkInput.trim()} className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-md hover:bg-indigo-500 disabled:bg-gray-500 disabled:cursor-not-allowed">
                        Add
                    </button>
                </div>
                {links.length > 0 && (
                <div className="mt-4">
                     <h3 className="text-sm font-semibold text-gray-300 mb-2">Links for Context ({links.length})</h3>
                     <ul className="space-y-2 max-h-32 overflow-y-auto pr-2 -mr-2">
                        {links.map(link => (
                            <li key={link} className="flex items-center justify-between p-2 bg-gray-700/50 rounded-md">
                                <div className="flex items-center gap-2 overflow-hidden">
                                <LinkIcon className="w-5 h-5 text-gray-400 flex-shrink-0"/>
                                <span className="text-sm text-gray-300 truncate" title={link}>{link}</span>
                                </div>
                                <button onClick={() => onLinkRemove(link)} disabled={isLoading} className="p-1 rounded-full text-gray-500 hover:text-red-400 hover:bg-gray-600 disabled:opacity-50" aria-label={`Remove ${link}`}>
                                    <XCircleIcon className="w-5 h-5" />
                                </button>
                            </li>
                        ))}
                     </ul>
                </div>
                )}
            </div>
        </div>

        <div className="p-4 border-t border-gray-700 mt-auto">
            <label htmlFor="custom-prompt" className="block text-sm font-medium text-gray-300 mb-2">
            Optional: Specific Instructions
            </label>
            <textarea
            id="custom-prompt"
            rows={2}
            value={customPrompt}
            onChange={(e) => onCustomPromptChange(e.target.value)}
            placeholder="e.g., Focus on security vulnerabilities and suggest refactors for performance."
            disabled={isLoading}
            className="w-full p-2 text-sm text-gray-200 bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            spellCheck="false"
            />
        </div>
    </div>
  );
};
