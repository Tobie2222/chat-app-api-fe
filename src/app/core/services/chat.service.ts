import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Room, CreateRoomDto } from '../models/room.model';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  private roomsSubject = new BehaviorSubject<Room[]>([]);
  readonly rooms$ = this.roomsSubject.asObservable();

  private activeRoomSubject = new BehaviorSubject<Room | null>(null);
  readonly activeRoom$ = this.activeRoomSubject.asObservable();

  getRooms() {
    return this.http.get<{ status: string; data: Room[] }>(`${this.api}/Rooms`).pipe(
      tap(res => this.roomsSubject.next(res.data ?? []))
    );
  }

  getRoom(id: number) {
    return this.http.get<{ status: string; data: Room }>(`${this.api}/Rooms/${id}`).pipe(
      tap(res => this.activeRoomSubject.next(res.data))
    );
  }

  createRoom(dto: CreateRoomDto) {
    return this.http.post<{ status: string; data: Room }>(`${this.api}/Rooms`, dto).pipe(
      tap(res => {
        const current = this.roomsSubject.getValue();
        this.roomsSubject.next([res.data, ...current]);
      })
    );
  }

  getMembers(roomId: number) {
    return this.http.get<{ status: string; data: any[] }>(`${this.api}/Rooms/${roomId}/members`);
  }

  addMembers(roomId: number, memberIds: number[]) {
    return this.http.post(`${this.api}/Rooms/${roomId}/members`, { memberIds });
  }

  removeMembers(roomId: number, memberIds: number[]) {
    return this.http.delete(`${this.api}/Rooms/${roomId}/members`, { body: { memberIds } });
  }

  updateRoomName(roomId: number, newName: string) {
    return this.http.patch(`${this.api}/Rooms/${roomId}/name`, { newName });
  }

  deleteRoom(roomId: number) {
    return this.http.delete(`${this.api}/Rooms/${roomId}`).pipe(
      tap(() => {
        const current = this.roomsSubject.getValue().filter(r => r.id !== roomId);
        this.roomsSubject.next(current);
      })
    );
  }

  setActiveRoom(room: Room | null) {
    this.activeRoomSubject.next(room);
  }

  updateRoomInList(room: Room) {
    const current = this.roomsSubject.getValue();
    const idx = current.findIndex(r => r.id === room.id);
    if (idx >= 0) {
      const updated = [...current];
      updated[idx] = { ...updated[idx], ...room };
      this.roomsSubject.next(updated);
    }
  }

  bumpRoom(roomId: number, lastMessage: any) {
    const current = this.roomsSubject.getValue();
    const idx = current.findIndex(r => r.id === roomId);
    if (idx >= 0) {
      const updated = [...current];
      const room = { ...updated[idx], lastMessage };
      updated.splice(idx, 1);
      this.roomsSubject.next([room, ...updated]);
    }
  }
}
