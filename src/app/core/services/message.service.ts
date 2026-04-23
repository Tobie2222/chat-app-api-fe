import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Message, CreateMessageDto } from '../models/message.model';

@Injectable({ providedIn: 'root' })
export class MessageService {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  private messagesMap = new Map<number, BehaviorSubject<Message[]>>();

  getMessagesSubject(roomId: number): BehaviorSubject<Message[]> {
    if (!this.messagesMap.has(roomId)) {
      this.messagesMap.set(roomId, new BehaviorSubject<Message[]>([]));
    }
    return this.messagesMap.get(roomId)!;
  }

  loadMessages(roomId: number, cursor?: number) {
    const params: Record<string, string> = {};
    if (cursor) params['cursor'] = cursor.toString();
    return this.http.get<{ status: string; data: Message[]; nextCursor?: number; hasMore?: boolean }>(
      `${this.api}/messages/${roomId}`,
      { params }
    );
  }

  sendMessage(roomId: number, dto: CreateMessageDto) {
    return this.http.post<{ status: string; data: Message }>(`${this.api}/messages/${roomId}`, dto);
  }

  deleteMessage(id: number) {
    return this.http.delete(`${this.api}/messages/${id}`);
  }

  updateMessage(id: number, content: string) {
    return this.http.patch(`${this.api}/messages/${id}`, { content });
  }

  markAsRead(roomId: number, messageId: number) {
    return this.http.patch(`${this.api}/messages/${roomId}/read/${messageId}`, {});
  }

  addMessageToRoom(roomId: number, message: Message) {
    const subject = this.getMessagesSubject(roomId);
    const current = subject.getValue();
    if (!current.find(m => m.id === message.id)) {
      subject.next([...current, message]);
    }
  }

  prependMessages(roomId: number, messages: Message[]) {
    const subject = this.getMessagesSubject(roomId);
    const current = subject.getValue();
    const newIds = new Set(current.map(m => m.id));
    const filtered = messages.filter(m => !newIds.has(m.id));
    subject.next([...filtered, ...current]);
  }

  setMessages(roomId: number, messages: Message[]) {
    const subject = this.getMessagesSubject(roomId);
    subject.next(messages);
  }

  clearRoom(roomId: number) {
    this.messagesMap.delete(roomId);
  }
}
