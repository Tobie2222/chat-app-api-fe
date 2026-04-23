import { User } from './user.model';

export type MessageType = 0 | 1 | 2; // 0=TEXT, 1=IMAGE, 2=FILE

export interface Message {
  id: number;
  roomId: number;
  senderId: number;
  content: string;
  type: MessageType;
  replyToId?: number | null;
  replyTo?: Message | null;
  sender?: User;
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string | null;
  // client-side only
  status?: 'sent' | 'delivered' | 'read';
  pending?: boolean;
}

export interface CreateMessageDto {
  content: string;
  type: MessageType;
  replyToId?: number;
}

export interface MessagePage {
  data: Message[];
  nextCursor?: number;
  hasMore: boolean;
}
