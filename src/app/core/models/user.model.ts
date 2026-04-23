export type UserStatus = 'online' | 'offline' | 'away';

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  avatar?: string;
  isOnline: boolean;
  status?: UserStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserProfile extends User {
  role: number;
  accountStatus: number;
}

export function getUserFullName(user: User): string {
  const first = user.firstName || '';
  const last = user.lastName || '';
  return `${first} ${last}`.trim() || user.email || '';
}

export function getUserInitials(user: User): string {
  const first = user.firstName?.[0] ?? '';
  const last = user.lastName?.[0] ?? '';
  const initials = (first + last).toUpperCase();
  if (initials) return initials;
  return (user.email?.[0] ?? '?').toUpperCase();
}
