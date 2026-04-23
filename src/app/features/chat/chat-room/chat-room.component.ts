import {
  Component, inject, signal, OnInit, OnDestroy, Input, ViewChild,
  ElementRef, AfterViewChecked, ChangeDetectionStrategy, ChangeDetectorRef, HostListener
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { CommonModule, AsyncPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription, Subject } from 'rxjs';
import { debounceTime, switchMap } from 'rxjs/operators';

import { ChatService } from '../../../core/services/chat.service';
import { MessageService } from '../../../core/services/message.service';
import { SocketService } from '../../../core/services/socket.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

import { Room } from '../../../core/models/room.model';
import { Message } from '../../../core/models/message.model';
import { User, getUserFullName } from '../../../core/models/user.model';

interface DayGroup { label: string; messages: MessageWithMeta[]; }
interface MessageWithMeta extends Message { isFirst: boolean; isLast: boolean; }

function dayLabel(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const todayStr = now.toDateString();
  const yest = new Date(now); yest.setDate(yest.getDate() - 1);
  if (d.toDateString() === todayStr) return 'Hôm nay';
  if (d.toDateString() === yest.toDateString()) return 'Hôm qua';
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: 'long', year: 'numeric' });
}

@Component({
  selector: 'app-chat-room',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AsyncPipe, FormsModule, RouterLink, AvatarComponent, SkeletonLoaderComponent, EmptyStateComponent],
  template: `
    @if (room()) {
      <div style="display:flex;flex-direction:column;height:100%;">
        <!-- Header -->
        <div class="chat-header">
          <button class="btn btn-icon d-md-none" (click)="goBack()">
            <i class="bi bi-arrow-left"></i>
          </button>

          <app-avatar [user]="otherUser()" [name]="roomName()" size="md" [showStatus]="room()!.type === 0"></app-avatar>

          <div class="chat-header-info">
            <div class="chat-title">{{ roomName() }}</div>
            <div class="chat-status">
              @if (typingUsers().size > 0) {
                <span>đang nhập...</span>
              } @else if (room()!.type === 0 && otherUser()?.isOnline) {
                <span>● Online</span>
              } @else if (room()!.type === 1) {
                <span style="color:var(--text-muted);">{{ room()!.members?.length ?? 0 }} thành viên</span>
              }
            </div>
          </div>

          <div class="chat-actions">
            <button class="btn btn-icon" title="Thông tin phòng" (click)="showInfo.set(!showInfo())">
              <i class="bi bi-info-circle"></i>
            </button>
          </div>
        </div>

        <!-- Messages -->
        <div style="position:relative;flex:1;min-height:0;display:flex;flex-direction:column;">
        <div class="messages-container" #messagesContainer (scroll)="onScroll($event)" style="flex:1;min-height:0;">
          @if (loadingMessages()) {
            <app-skeleton-loader type="message" [count]="8" />
          } @else if (dayGroups().length === 0) {
            <app-empty-state
              icon="chat-dots"
              title="Bắt đầu cuộc trò chuyện"
              description="Gửi tin nhắn đầu tiên để khởi đầu nhé!"
            />
          } @else {
            @if (loadingMore()) {
              <div style="text-align:center;padding:0.75rem;color:var(--text-muted);font-size:0.8rem;">
                <span class="spinner-border spinner-border-sm me-2"></span>Đang tải thêm...
              </div>
            }

            @for (group of dayGroups(); track group.label) {
              <div class="date-divider">
                <span>{{ group.label }}</span>
              </div>

              @for (msg of group.messages; track msg.id) {
                <div class="message-group" [class.mine]="isMyMessage(msg)" [class.theirs]="!isMyMessage(msg)">
                  <div class="message-row">
                    @if (!isMyMessage(msg) && msg.isLast) {
                      <app-avatar [user]="getSender(msg)" size="sm"></app-avatar>
                    } @else if (!isMyMessage(msg)) {
                      <div style="width:32px;flex-shrink:0;"></div>
                    }

                    <div
                      class="message-bubble"
                      [class.first-in-group]="msg.isFirst"
                      [class.last-in-group]="msg.isLast"
                      (contextmenu)="onContextMenu($event, msg)"
                    >
                      @if (!isMyMessage(msg) && msg.isFirst && room()!.type === 1) {
                        <div style="font-size:0.72rem;font-weight:600;color:var(--primary);margin-bottom:3px;">
                          {{ getSenderName(msg) }}
                        </div>
                      }

                      @if (msg.replyTo) {
                        <div class="reply-preview">
                          <div style="font-weight:600;font-size:0.72rem;opacity:0.8;">
                            {{ getSenderName(msg.replyTo) }}
                          </div>
                          <div>{{ msg.replyTo.content.slice(0, 60) }}</div>
                        </div>
                      }

                      @if (msg.type === 0) {
                        <span [innerHTML]="formatContent(msg.content)"></span>
                      } @else if (msg.type === 1) {
                        <img [src]="msg.content" style="max-width:200px;border-radius:8px;display:block;" alt="image">
                      } @else {
                        <a [href]="msg.content" style="color:inherit;text-decoration:underline;">
                          <i class="bi bi-paperclip me-1"></i>Tệp đính kèm
                        </a>
                      }

                      <div class="message-time">
                        {{ formatMsgTime(msg.createdAt) }}
                        @if (isMyMessage(msg)) {
                          <i class="bi bi-check2-all" style="font-size:0.75rem;"></i>
                        }
                      </div>
                    </div>
                  </div>
                </div>
              }
            }

            <!-- Typing indicator -->
            @if (typingUsers().size > 0) {
              <div class="message-group theirs">
                <div class="message-row">
                  <div style="width:32px;flex-shrink:0;"></div>
                  <div class="typing-indicator">
                    <span></span><span></span><span></span>
                  </div>
                </div>
              </div>
            }
          }
        </div>

        <!-- Jump to bottom -->
        @if (showScrollBtn()) {
          <button
            style="position:absolute;bottom:0.75rem;right:1rem;width:36px;height:36px;border-radius:50%;background:var(--primary);color:#fff;border:none;box-shadow:0 2px 8px rgba(0,0,0,0.25);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:10;"
            (click)="scrollToBottom()"
          >
            <i class="bi bi-chevron-down"></i>
          </button>
        }
        </div>

        <!-- Reply Bar -->
        @if (replyTo()) {
          <div style="padding:0 1rem;">
            <div class="reply-bar" style="background:var(--bg-surface);">
              <i class="bi bi-reply-fill" style="color:var(--primary);"></i>
              <div class="reply-text">
                <strong>{{ getSenderName(replyTo()!) }}</strong>: {{ replyTo()?.content?.slice(0, 50) }}
              </div>
              <button class="reply-close" (click)="replyTo.set(null)">
                <i class="bi bi-x"></i>
              </button>
            </div>
          </div>
        }

        <!-- Footer Input -->
        <div class="chat-footer">
          <!-- Emoji Picker -->
          @if (showEmojiPicker()) {
            <div class="emoji-picker" (click)="$event.stopPropagation()">
              <div class="emoji-grid">
                @for (e of EMOJIS; track e) {
                  <button class="emoji-btn" (click)="insertEmoji(e)">{{ e }}</button>
                }
              </div>
            </div>
          }

          <div class="chat-input-wrapper">
            <button class="btn btn-icon" style="color:var(--text-muted);" title="Đính kèm">
              <i class="bi bi-paperclip"></i>
            </button>

            <textarea
              #msgInput
              class="chat-textarea"
              placeholder="Nhắn tin..."
              [(ngModel)]="inputText"
              (keydown)="onKeydown($event)"
              (input)="onInputChange()"
              rows="1"
            ></textarea>

            <button
              class="btn btn-icon"
              [style.color]="showEmojiPicker() ? 'var(--primary)' : 'var(--text-muted)'"
              title="Emoji"
              (click)="showEmojiPicker.set(!showEmojiPicker()); $event.stopPropagation()"
            >
              <i class="bi bi-emoji-smile"></i>
            </button>

            <button
              class="send-btn"
              [disabled]="!canSend()"
              (click)="sendMessage()"
              title="Gửi (Enter)"
            >
              <i class="bi bi-send-fill"></i>
            </button>
          </div>
        </div>
      </div>
    } @else if (!loading()) {
      <div style="display:flex;align-items:center;justify-content:center;height:100%;flex-direction:column;gap:1rem;">
        <div style="width:80px;height:80px;background:var(--bg-surface-2);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:2rem;color:var(--text-muted);">
          💬
        </div>
        <h3 style="font-size:1.125rem;font-weight:600;color:var(--text-secondary);">Chọn một cuộc trò chuyện</h3>
        <p style="font-size:0.875rem;color:var(--text-muted);text-align:center;max-width:240px;">
          Chọn một phòng chat từ danh sách bên trái để bắt đầu nhắn tin.
        </p>
      </div>
    }

    <!-- Context Menu -->
    @if (contextMenuMsg()) {
      <div
        style="position:fixed;background:var(--bg-surface);border:1px solid var(--border-color);border-radius:10px;box-shadow:var(--shadow-md);padding:0.375rem;z-index:200;min-width:160px;"
        [style.top]="contextMenuY() + 'px'"
        [style.left]="contextMenuX() + 'px'"
        (clickoutside)="contextMenuMsg.set(null)"
      >
        <button class="dropdown-item" (click)="replyMessage()">
          <i class="bi bi-reply me-2"></i>Trả lời
        </button>
        @if (isMyMessage(contextMenuMsg()!)) {
          <button class="dropdown-item text-danger" (click)="deleteMessage()">
            <i class="bi bi-trash me-2"></i>Xoá
          </button>
        }
        <button class="dropdown-item" (click)="copyMessage()">
          <i class="bi bi-clipboard me-2"></i>Sao chép
        </button>
      </div>
    }
  `,
})
export class ChatRoomComponent implements OnInit, OnDestroy, AfterViewChecked {
  @Input() set id(val: string) {
    const newId = parseInt(val, 10);
    if (!isNaN(newId) && newId !== this.roomId()) {
      this.roomId.set(newId);
      if (this._initialized) this.initRoom(newId);
    }
  }

  @ViewChild('messagesContainer') messagesContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('msgInput') msgInput!: ElementRef<HTMLTextAreaElement>;

  private chatSvc = inject(ChatService);
  private msgSvc = inject(MessageService);
  private socketSvc = inject(SocketService);
  private authSvc = inject(AuthService);
  private toastSvc = inject(ToastService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private titleSvc = inject(Title);

  roomId = signal<number | null>(null);
  room = signal<Room | null>(null);
  loading = signal(true);
  loadingMessages = signal(true);
  loadingMore = signal(false);
  showInfo = signal(false);

  inputText = '';
  replyTo = signal<Message | null>(null);
  typingUsers = signal<Set<number>>(new Set());

  showEmojiPicker = signal(false);
  readonly EMOJIS = [
    '😀','😂','😍','🥰','😘','😊','😁','🤣','😅','😇','🥳','🤩','😉','😋','😏','😒',
    '🙄','😤','😡','😢','😭','😱','🤔','🤗','🫡','🥹','😴','💀','👀','💪','👍','👎',
    '🙏','🤝','✌️','🤞','💯','❤️','🧡','💛','💚','💙','💜','🖤','💔','❤️‍🔥','🎉',
    '🎊','🔥','⭐','🌟','💫','✨','🌈','🌸','🌺','🍀','🎵','🎶','🎮','🏆','🚀','💬',
  ];

  contextMenuMsg = signal<Message | null>(null);
  contextMenuX = signal(0);
  contextMenuY = signal(0);

  messages: Message[] = [];
  dayGroups = signal<DayGroup[]>([]);
  nextCursor = signal<number | undefined>(undefined);
  hasMore = signal(false);

  showScrollBtn = signal(false);

  private subs = new Subscription();
  private roomSubs = new Subscription();
  private _initialized = false;
  private shouldScrollBottom = false;
  private typingTimeout?: ReturnType<typeof setTimeout>;
  private typingSubject = new Subject<void>();

  ngOnInit() {
    this._initialized = true;

    this.subs.add(
      this.chatSvc.activeRoom$.subscribe(r => {
        if (r && r.id === this.roomId()) this.room.set(r);
      })
    );

    this.subs.add(
      this.chatSvc.rooms$.subscribe(() => {
        const id = this.roomId();
        if (id) {
          const r = this.chatSvc['roomsSubject'].getValue().find(x => x.id === id);
          if (r) this.room.set(r);
        }
      })
    );

    this.setupSocketListeners();
    this.setupTypingDebounce();

    const id = this.roomId();
    if (id) this.initRoom(id);
  }

  private initRoom(id: number) {
    this.roomSubs.unsubscribe();
    this.roomSubs = new Subscription();

    this.replyTo.set(null);
    this.typingUsers.set(new Set());
    this.showEmojiPicker.set(false);
    this.contextMenuMsg.set(null);
    this.watchRoomId();
  }

  private watchRoomId() {
    const id = this.roomId();
    if (!id) return;

    this.loading.set(true);
    this.loadingMessages.set(true);
    this.messages = [];
    this.dayGroups.set([]);

    this.roomSubs.add(
      this.chatSvc.getRoom(id).subscribe({
        next: (res) => {
          this.room.set(res.data);
          this.loading.set(false);
          this.socketSvc.joinRoom(id);
          this.loadInitialMessages(id);
          this.titleSvc.setTitle(this.roomName() + ' — Chat');
          this.cdr.markForCheck();
        },
        error: () => {
          this.loading.set(false);
          this.cdr.markForCheck();
        },
      })
    );

    this.roomSubs.add(
      this.msgSvc.getMessagesSubject(id).subscribe(msgs => {
        this.messages = msgs;
        this.dayGroups.set(this.buildDayGroups(msgs));
        this.cdr.markForCheck();
      })
    );
  }

  private loadInitialMessages(roomId: number) {
    this.msgSvc.loadMessages(roomId).subscribe({
      next: (res) => {
        this.msgSvc.setMessages(roomId, (res.data ?? []).reverse());
        this.nextCursor.set(res.nextCursor);
        this.hasMore.set(res.hasMore ?? false);
        this.loadingMessages.set(false);
        this.shouldScrollBottom = true;
        this.cdr.markForCheck();
      },
      error: () => { this.loadingMessages.set(false); this.cdr.markForCheck(); },
    });
  }

  private setupSocketListeners() {
    this.subs.add(
      this.socketSvc.onUserTyping$.subscribe(e => {
        const id = this.roomId();
        if (!id) return;
        const cur = new Set(this.typingUsers());
        if (e.isTyping) cur.add(e.userId); else cur.delete(e.userId);
        this.typingUsers.set(cur);
        this.shouldScrollBottom = e.isTyping;
        this.cdr.markForCheck();
      })
    );
  }

  private setupTypingDebounce() {
    this.subs.add(
      this.typingSubject.pipe(debounceTime(1500)).subscribe(() => {
        const id = this.roomId();
        if (id) this.socketSvc.sendTyping(id, false);
      })
    );
  }

  ngAfterViewChecked() {
    if (this.shouldScrollBottom && this.messagesContainer) {
      const el = this.messagesContainer.nativeElement;
      el.scrollTop = el.scrollHeight;
      this.shouldScrollBottom = false;
    }
  }

  onScroll(e: Event) {
    const el = e.target as HTMLDivElement;
    if (el.scrollTop < 80 && this.hasMore() && !this.loadingMore()) {
      this.loadMoreMessages();
    }
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    this.showScrollBtn.set(distFromBottom > 200);
  }

  scrollToBottom() {
    if (this.messagesContainer) {
      const el = this.messagesContainer.nativeElement;
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
    this.showScrollBtn.set(false);
  }

  loadMoreMessages() {
    const id = this.roomId();
    const cursor = this.nextCursor();
    if (!id || !cursor) return;

    this.loadingMore.set(true);
    const prevHeight = this.messagesContainer?.nativeElement.scrollHeight ?? 0;

    this.msgSvc.loadMessages(id, cursor).subscribe({
      next: (res) => {
        this.msgSvc.prependMessages(id, (res.data ?? []).reverse());
        this.nextCursor.set(res.nextCursor);
        this.hasMore.set(res.hasMore ?? false);
        this.loadingMore.set(false);
        setTimeout(() => {
          if (this.messagesContainer) {
            const el = this.messagesContainer.nativeElement;
            el.scrollTop = el.scrollHeight - prevHeight;
          }
        }, 0);
        this.cdr.markForCheck();
      },
      error: () => { this.loadingMore.set(false); this.cdr.markForCheck(); },
    });
  }

  @HostListener('document:click')
  onDocClick() {
    if (this.showEmojiPicker()) this.showEmojiPicker.set(false);
  }

  insertEmoji(emoji: string) {
    this.inputText += emoji;
    this.showEmojiPicker.set(false);
    this.msgInput?.nativeElement.focus();
  }

  canSend(): boolean { return this.inputText.trim().length > 0; }

  onKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      this.sendMessage();
    }
  }

  onInputChange() {
    const el = this.msgInput?.nativeElement;
    if (el) { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 120) + 'px'; }

    const id = this.roomId();
    if (id && this.inputText.trim()) {
      this.socketSvc.sendTyping(id, true);
      this.typingSubject.next();
    }
  }

  sendMessage() {
    if (!this.canSend()) return;
    this.showEmojiPicker.set(false);
    const id = this.roomId();
    if (!id) return;

    const content = this.inputText.trim();
    const replyToId = this.replyTo()?.id;
    this.inputText = '';
    this.replyTo.set(null);

    const me = this.authSvc.currentUser();
    const optimistic: Message = {
      id: Date.now(),
      roomId: id,
      senderId: me?.id ?? 0,
      content,
      type: 0,
      replyToId,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    this.msgSvc.addMessageToRoom(id, optimistic);
    this.shouldScrollBottom = true;

    this.msgSvc.sendMessage(id, { content, type: 0, replyToId }).subscribe({
      next: (res) => {
        const msgs = this.msgSvc.getMessagesSubject(id).getValue();
        const updated = msgs.map(m => m.id === optimistic.id ? res.data : m);
        this.msgSvc.setMessages(id, updated);
        this.socketSvc.sendTyping(id, false);
        this.cdr.markForCheck();
      },
      error: () => {
        this.toastSvc.error('Gửi thất bại', 'Không thể gửi tin nhắn');
        const msgs = this.msgSvc.getMessagesSubject(id).getValue();
        this.msgSvc.setMessages(id, msgs.filter(m => m.id !== optimistic.id));
        this.cdr.markForCheck();
      },
    });

    const el = this.msgInput?.nativeElement;
    if (el) { el.style.height = 'auto'; el.focus(); }
  }

  isMyMessage(msg: Message): boolean {
    return msg.senderId === this.authSvc.currentUser()?.id;
  }

  getSender(msg: Message): User | undefined {
    return this.room()?.members?.find(m => m.id === msg.senderId);
  }

  getSenderName(msg: Message): string {
    const user = this.getSender(msg);
    return user ? getUserFullName(user) : 'Người dùng';
  }

  otherUser() {
    const me = this.authSvc.currentUser();
    return this.room()?.members?.find(m => m.id !== me?.id);
  }

  roomName(): string {
    const r = this.room();
    if (!r) return '';
    if (r.type === 1) return r.name ?? 'Nhóm';
    const other = this.otherUser();
    return other ? getUserFullName(other) : `Phòng ${r.id}`;
  }

  formatContent(content: string): string {
    const escaped = content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const linked = escaped.replace(
      /(https?:\/\/[^\s<>"']+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;word-break:break-all;">$1</a>',
    );
    return linked.replace(/\n/g, '<br>');
  }

  formatMsgTime(dateStr: string): string {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }

  private buildDayGroups(messages: Message[]): DayGroup[] {
    const groups = new Map<string, Message[]>();
    for (const msg of messages) {
      const label = dayLabel(msg.createdAt);
      const arr = groups.get(label) ?? [];
      arr.push(msg);
      groups.set(label, arr);
    }

    return Array.from(groups.entries()).map(([label, msgs]) => ({
      label,
      messages: msgs.map((msg, i, arr) => {
        const prev = arr[i - 1];
        const next = arr[i + 1];
        return {
          ...msg,
          isFirst: !prev || prev.senderId !== msg.senderId,
          isLast: !next || next.senderId !== msg.senderId,
        };
      }),
    }));
  }

  onContextMenu(e: MouseEvent, msg: Message) {
    e.preventDefault();
    this.contextMenuMsg.set(msg);
    this.contextMenuX.set(Math.min(e.clientX, window.innerWidth - 180));
    this.contextMenuY.set(Math.min(e.clientY, window.innerHeight - 120));
  }

  replyMessage() {
    if (this.contextMenuMsg()) {
      this.replyTo.set(this.contextMenuMsg());
      this.contextMenuMsg.set(null);
      this.msgInput?.nativeElement.focus();
    }
  }

  deleteMessage() {
    const msg = this.contextMenuMsg();
    if (!msg) return;
    const id = this.roomId();
    this.contextMenuMsg.set(null);
    if (!id) return;

    this.msgSvc.deleteMessage(msg.id).subscribe({
      next: () => {
        const msgs = this.msgSvc.getMessagesSubject(id).getValue();
        this.msgSvc.setMessages(id, msgs.filter(m => m.id !== msg.id));
        this.cdr.markForCheck();
      },
      error: () => this.toastSvc.error('Lỗi', 'Không thể xoá tin nhắn'),
    });
  }

  copyMessage() {
    const msg = this.contextMenuMsg();
    if (msg) navigator.clipboard.writeText(msg.content).catch(() => {});
    this.contextMenuMsg.set(null);
  }

  goBack() {
    this.router.navigate(['/chat']);
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
    this.roomSubs.unsubscribe();
    clearTimeout(this.typingTimeout);
    this.typingSubject.complete();
    this.titleSvc.setTitle('Chat');
  }
}
