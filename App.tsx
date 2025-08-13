
import React, { useState, useCallback } from 'react';
import { Header } from './components/Header';
import { CodeInput } from './components/CodeInput';
import { ReviewOutput } from './components/ReviewOutput';
import { ChatView } from './components/ChatView';
import { reviewCode, continueChat } from './services/geminiService';
import type { ChatSession, Message, AiProvider, CodeFile } from './types';
import { SparklesIcon } from './components/icons/SparklesIcon';
import { readFileAsText, detectLanguage } from './utils/fileUtils';
import { parseGitHubUrl, fetchGitHubRepoContents } from './utils/github';

const App: React.FC = () => {
  const [files, setFiles] = useState<CodeFile[]>([]);
  const [links, setLinks] = useState<string[]>([]);
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [aiProvider, setAiProvider] = useState<AiProvider>('gemini');

  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [activeSessionIndex, setActiveSessionIndex] = useState<number | null>(null);

  const handleFilesChange = async (newFiles: FileList) => {
    setError(null);
    const uniqueNewFiles = Array.from(newFiles).filter(
      (file) => !files.some((existingFile) => existingFile.name === file.name)
    );

    if (uniqueNewFiles.length === 0) return;

    try {
      const processedFiles: CodeFile[] = await Promise.all(
        uniqueNewFiles.map(async (file) => ({
          name: file.name,
          content: await readFileAsText(file),
          language: detectLanguage(file.name),
        }))
      );
      setFiles((prevFiles) => [...prevFiles, ...processedFiles]);
    } catch (e) {
      setError('Failed to read one or more files.');
      console.error(e);
    }
  };
  
  const handleFileRemove = (fileName: string) => {
    setFiles((prevFiles) => prevFiles.filter((file) => file.name !== fileName));
  };

  const handleLinkAdd = (url: string) => {
    if (url && !links.includes(url)) {
      setLinks(prevLinks => [...prevLinks, url]);
    }
  };

  const handleLinkRemove = (url: string) => {
    setLinks(prevLinks => prevLinks.filter(l => l !== url));
  };


  const handleReview = useCallback(async () => {
    if (files.length === 0 && links.length === 0) {
      setError('Please add files or links to review.');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setChatSessions([]);
    setActiveSessionIndex(null);

    try {
      const allCodeFiles: CodeFile[] = [...files];
      const contextualLinks: string[] = [];
      const fetchErrors: string[] = [];

      for (const url of links) {
        const githubRepo = parseGitHubUrl(url);
        if (githubRepo) {
          try {
            const repoFiles = await fetchGitHubRepoContents(githubRepo.owner, githubRepo.repo);
            allCodeFiles.push(...repoFiles);
          } catch (e) {
            const message = e instanceof Error ? e.message : 'Unknown error';
            fetchErrors.push(`Failed to fetch repository ${url}: ${message}`);
          }
        } else {
          contextualLinks.push(url);
        }
      }

      if (fetchErrors.length > 0) {
          setError(fetchErrors.join('\n'));
          // Continue with whatever was successfully fetched
      }
      
      if (allCodeFiles.length === 0 && contextualLinks.length === 0) {
        setError('Could not find or fetch any content to review. Please check your links or add files.');
        setIsLoading(false);
        return;
      }

      const topics = await reviewCode(allCodeFiles, contextualLinks, customPrompt, aiProvider);
      
      const sessions: ChatSession[] = topics.map(topic => ({
        title: topic.title,
        summary: topic.summary,
        history: [{ role: 'model', content: `Let's discuss **${topic.title}**. ${topic.summary}` }],
      }));
      setChatSessions(sessions);

    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`Failed to get review. ${message}`);
    } finally {
      setIsLoading(false);
    }
  }, [files, links, customPrompt, aiProvider]);

  const handleSendMessage = async (message: string) => {
    if (activeSessionIndex === null) return;
    
    const updatedSessions = [...chatSessions];
    const currentSession = updatedSessions[activeSessionIndex];
    const updatedHistory: Message[] = [...currentSession.history, { role: 'user', content: message }];
    currentSession.history = updatedHistory;
    setChatSessions(updatedSessions);
    setIsLoading(true);

    try {
        const aiResponse = await continueChat(updatedHistory, aiProvider);
        const finalHistory: Message[] = [...updatedHistory, { role: 'model', content: aiResponse }];
        currentSession.history = finalHistory;
        setChatSessions([...chatSessions]);
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        const errorHistory: Message[] = [...updatedHistory, { role: 'model', content: `Sorry, I encountered an error: ${errorMessage}` }];
        currentSession.history = errorHistory;
        setChatSessions([...chatSessions]);
    } finally {
        setIsLoading(false);
    }
  };
  
  const activeSession = activeSessionIndex !== null ? chatSessions[activeSessionIndex] : null;
  const hasInputs = files.length > 0 || links.length > 0;

  return (
    <div className="flex flex-col h-full font-sans bg-gray-900 text-gray-200">
      <Header />
      <main className="flex-grow flex flex-col p-6 overflow-hidden gap-6">
        {activeSession ? (
            <ChatView
                session={activeSession}
                onSendMessage={handleSendMessage}
                onBack={() => setActiveSessionIndex(null)}
                isLoading={isLoading}
            />
        ) : chatSessions.length > 0 ? (
           <ReviewOutput
             sessions={chatSessions}
             onSessionSelect={setActiveSessionIndex}
             isLoading={isLoading}
             error={error}
           />
        ) : (
            <div className="grid md:grid-cols-2 gap-6 flex-grow overflow-hidden">
                 <CodeInput
                    files={files}
                    onFilesChange={handleFilesChange}
                    onFileRemove={handleFileRemove}
                    links={links}
                    onLinkAdd={handleLinkAdd}
                    onLinkRemove={handleLinkRemove}
                    customPrompt={customPrompt}
                    onCustomPromptChange={setCustomPrompt}
                    isLoading={isLoading}
                />
                <ReviewOutput
                    sessions={[]}
                    onSessionSelect={() => {}}
                    isLoading={isLoading}
                    error={error}
                />
            </div>
        )}
      </main>
      <footer className="px-6 py-4 border-t border-gray-700/50 flex justify-between items-center">
        <div>
          <span className="text-sm text-gray-400 mr-3 font-medium">AI Provider:</span>
          <div className="inline-flex rounded-md shadow-sm" role="group">
            <button
              type="button"
              disabled={isLoading || chatSessions.length > 0}
              className={`px-4 py-2 text-sm font-medium ${aiProvider === 'gemini' ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'} rounded-l-lg border border-gray-600 focus:z-10 focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors`}
              onClick={() => setAiProvider('gemini')}
            >
              Gemini
            </button>
            <button
              type="button"
              disabled={isLoading || chatSessions.length > 0}
              className={`px-4 py-2 text-sm font-medium ${aiProvider === 'groq' ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'} rounded-r-md border-t border-b border-r border-gray-600 focus:z-10 focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors`}
              onClick={() => setAiProvider('groq')}
            >
              Groq
            </button>
          </div>
        </div>
        <button
          onClick={handleReview}
          disabled={isLoading || chatSessions.length > 0 || !hasInputs}
          className="flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white bg-indigo-600 rounded-lg shadow-md hover:bg-indigo-500 disabled:bg-gray-500 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-indigo-500 transition-colors duration-200"
        >
          {isLoading ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Reviewing...
            </>
          ) : (
            <>
              <SparklesIcon className="h-5 w-5" />
              Review Code
            </>
          )}
        </button>
      </footer>
    </div>
  );
};

export default App;
