import { User } from './user.model';
import { Message } from './message.model';

export type RoomType = 0 | 1; // 0=DM, 1=GROUP

export interface Room {
  id: number;
  name?: string;
  type: RoomType;
  createdById: number;
  members?: User[];
  lastMessage?: Message | null;
  unreadCount?: number;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
  // resolved on client
  displayName?: string;
  displayAvatar?: string;
  otherUser?: User;
}

export interface CreateRoomDto {
  type: RoomType;
  name?: string;
  memberIds: number[];
}
