
import type { CodeFile } from '../types';
import { detectLanguage } from './fileUtils';
import { SUPPORTED_LANGUAGES } from '../constants';

const GH_API_BASE = 'https://api.github.com';
const SUPPORTED_EXTENSIONS = new Set(SUPPORTED_LANGUAGES.flatMap(lang => lang.extensions));

export const parseGitHubUrl = (url: string): { owner: string; repo: string } | null => {
  try {
    const urlObj = new URL(url);
    if (urlObj.hostname !== 'github.com') {
      return null;
    }
    const pathParts = urlObj.pathname.split('/').filter(Boolean);
    if (pathParts.length >= 2) {
      const [owner, repo] = pathParts;
      return { owner, repo: repo.replace('.git', '') };
    }
    return null;
  } catch (e) {
    return null; // Invalid URL
  }
};

interface GitHubContent {
  name: string;
  path: string;
  type: 'file' | 'dir';
  download_url: string | null;
}

async function fetchRepoDir(owner: string, repo: string, path: string = ''): Promise<CodeFile[]> {
    const response = await fetch(`${GH_API_BASE}/repos/${owner}/${repo}/contents/${path}`);
    if (!response.ok) {
        if (response.status === 404) {
             throw new Error(`Repository or path not found. Please check the URL and ensure it's a public repository.`);
        }
        if (response.status === 403) {
            const rateLimitData = await response.json().catch(()=>({}));
            if (rateLimitData.message && rateLimitData.message.includes('API rate limit exceeded')) {
                throw new Error('GitHub API rate limit exceeded. Please wait a while before trying again.');
            }
        }
        throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
    }
    const contents: GitHubContent[] = await response.json();

    let files: CodeFile[] = [];
    const promises: Promise<any>[] = [];

    for (const item of contents) {
        if (item.type === 'dir') {
            promises.push(
                fetchRepoDir(owner, repo, item.path).then(subDirFiles => {
                    files.push(...subDirFiles);
                })
            );
        } else if (item.type === 'file' && item.download_url) {
            const extension = item.name.split('.').pop()?.toLowerCase() || '';
            if (SUPPORTED_EXTENSIONS.has(extension)) {
                promises.push(
                    fetch(item.download_url)
                        .then(contentResponse => {
                            if (contentResponse.ok) {
                                return contentResponse.text();
                            }
                            return null;
                        })
                        .then(content => {
                            if (content) {
                                files.push({
                                    name: item.path,
                                    content,
                                    language: detectLanguage(item.name)
                                });
                            }
                        })
                        .catch(e => {
                            console.warn(`Could not fetch file content: ${item.download_url}`, e);
                        })
                );
            }
        }
    }
    
    await Promise.all(promises);
    return files;
}

export const fetchGitHubRepoContents = async (owner: string, repo: string): Promise<CodeFile[]> => {
    return fetchRepoDir(owner, repo);
};
