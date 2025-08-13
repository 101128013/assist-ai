
import { SUPPORTED_LANGUAGES } from '../constants';

export const readFileAsText = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
};

export const detectLanguage = (fileName: string): string => {
  const extension = fileName.split('.').pop()?.toLowerCase() || '';
  const foundLang = SUPPORTED_LANGUAGES.find(lang => lang.extensions.includes(extension));
  return foundLang?.value || 'plaintext';
};
