export enum AppView {
  CHAT = 'CHAT',
  VISION = 'VISION',
  LIVE = 'LIVE'
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  isLoading?: boolean;
  image?: string; // Base64 data URI
}

export enum LiveStatus {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  ERROR = 'error'
}
