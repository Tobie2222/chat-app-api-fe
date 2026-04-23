import { Injectable, inject, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { Message } from '../models/message.model';

export interface TypingEvent { userId: number; isTyping: boolean; }
export interface UserStatusEvent { userId: number; }
export interface MessageReadEvent { userId: number; messageId: number; }

@Injectable({ providedIn: 'root' })
export class SocketService implements OnDestroy {
  private auth = inject(AuthService);
  private socket!: Socket;

  readonly onNewMessage$ = new Subject<Message>();
  readonly onUserTyping$ = new Subject<TypingEvent>();
  readonly onUserOnline$ = new Subject<UserStatusEvent>();
  readonly onUserOffline$ = new Subject<UserStatusEvent>();
  readonly onMessageRead$ = new Subject<MessageReadEvent>();
  readonly onConnected$ = new Subject<void>();

  connect() {
    const token = this.auth.getAccessToken();
    if (!token || this.socket?.connected) return;

    this.socket = io(environment.socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    this.socket.on('connect', () => this.onConnected$.next());

    this.socket.on('new-message', (msg: Message) => this.onNewMessage$.next(msg));
    this.socket.on('user-typing', (e: TypingEvent) => this.onUserTyping$.next(e));
    this.socket.on('user-online', (e: UserStatusEvent) => this.onUserOnline$.next(e));
    this.socket.on('user-offline', (e: UserStatusEvent) => this.onUserOffline$.next(e));
    this.socket.on('message-read', (e: MessageReadEvent) => this.onMessageRead$.next(e));

    this.socket.on('connect_error', (err: Error) => {
      console.warn('Socket connection error:', err.message);
    });
  }

  disconnect() {
    this.socket?.disconnect();
  }

  joinRoom(roomId: number) {
    this.socket?.emit('join-room', { roomId });
  }

  sendMessage(roomId: number, content: string, type: number = 0, replyToId?: number) {
    this.socket?.emit('send-message', { roomId, content, type, replyToId });
  }

  sendTyping(roomId: number, isTyping: boolean) {
    this.socket?.emit('typing', { roomId, isTyping });
  }

  markRead(roomId: number, messageId: number) {
    this.socket?.emit('read-message', { roomId, messageId });
  }

  get connected(): boolean { return this.socket?.connected ?? false; }

  ngOnDestroy() { this.disconnect(); }
}
