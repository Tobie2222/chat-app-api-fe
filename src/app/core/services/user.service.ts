import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { User } from '../models/user.model';

interface UpdateProfileDto { firstName?: string; lastName?: string; phoneNumber?: string; }

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  updateProfile(dto: UpdateProfileDto) {
    return this.http.patch<{ status: string; data: User }>(`${this.api}/users/me`, dto);
  }

  updatePassword(password: string) {
    return this.http.patch(`${this.api}/users/update-password`, { password });
  }

  updateAvatar(avatarUrl: string) {
    return this.http.patch<{ status: string; data: User }>(`${this.api}/users/me/avatar`, { avatarUrl });
  }

  getAvatarUploadUrl(ext: string) {
    return this.http.get<{ uploadUrl: string; avatarUrl: string }>(`${this.api}/users/me/avatar/upload-url`, {
      params: { ext }
    });
  }

  searchUsers(query: string) {
    return this.http.get<{ status: string; data: User[] }>(`${this.api}/users/search`, {
      params: { query }
    });
  }
}
