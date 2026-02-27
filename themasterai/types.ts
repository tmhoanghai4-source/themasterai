
export enum AIMode {
  CHAT = 'Chat',
  CODE = 'Code',
  DEEP = 'Deep',
  FAST = 'Fast',
  CREATIVE = 'Creative',
  MATH = 'Math',
  TRADING = 'Trading'
}

export enum Language {
  ENGLISH = 'English',
  SPANISH = 'Spanish',
  FRENCH = 'French',
  GERMAN = 'German',
  CHINESE = 'Chinese',
  JAPANESE = 'Japanese',
  VIETNAMESE = 'Vietnamese'
}

export interface Attachment {
  name: string;
  type: 'image' | 'file';
  mimeType: string;
  data: string; // Base64
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  thought?: string;
  attachments?: Attachment[];
  groundingSources?: GroundingSource[];
  timestamp: number;
}

export interface TranslationStrings {
  placeholder: string;
  send: string;
  thinking: string;
  newChat: string;
  history: string;
  settings: string;
  modes: { [key in AIMode]: string };
  languages: { [key in Language]: string };
  attachmentAdded: string;
  copy: string;
  copied: string;
}

export type Translations = {
  [key in Language]: TranslationStrings;
};
