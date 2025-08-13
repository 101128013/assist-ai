
export interface Language {
  value: string;
  label: string;
  extensions: string[];
}

export const SUPPORTED_LANGUAGES: Language[] = [
  { value: 'javascript', label: 'JavaScript', extensions: ['js', 'jsx', 'mjs', 'cjs'] },
  { value: 'typescript', label: 'TypeScript', extensions: ['ts', 'tsx', 'mts', 'cts'] },
  { value: 'python', label: 'Python', extensions: ['py', 'pyw'] },
  { value: 'java', label: 'Java', extensions: ['java'] },
  { value: 'csharp', label: 'C#', extensions: ['cs', 'csx'] },
  { value: 'go', label: 'Go', extensions: ['go'] },
  { value: 'rust', label: 'Rust', extensions: ['rs'] },
  { value: 'html', label: 'HTML', extensions: ['html', 'htm'] },
  { value: 'css', label: 'CSS', extensions: ['css'] },
  { value: 'sql', label: 'SQL', extensions: ['sql'] },
  { value: 'json', label: 'JSON', extensions: ['json'] },
  { value: 'markdown', label: 'Markdown', extensions: ['md', 'markdown'] },
];
