import { Component, inject, signal, Output, EventEmitter, OnInit, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { ChatService } from '../../../core/services/chat.service';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';
import { ThemeToggleComponent } from '../../../shared/components/theme-toggle/theme-toggle.component';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { Room } from '../../../core/models/room.model';
import { User, getUserFullName } from '../../../core/models/user.model';
import { AsyncPipe } from '@angular/common';
import { debounceTime, Subject, switchMap } from 'rxjs';

type TabType = 'all' | 'groups' | 'unread';

@Component({
  selector: 'app-chat-list',
  standalone: true,
  imports: [CommonModule, AsyncPipe, FormsModule, RouterLink, AvatarComponent, SkeletonLoaderComponent, ThemeToggleComponent],
  template: `
    <!-- Sidebar Header -->
    <div class="sidebar-header">
      <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.75rem;">
        <div style="flex:1;">
          <div style="display:flex;align-items:center;gap:0.5rem;">
            <app-avatar [user]="currentUser()" size="md" [showStatus]="true" style="cursor:pointer;" routerLink="/profile"></app-avatar>
            <div style="flex:1;min-width:0;">
              <div style="font-size:0.875rem;font-weight:600;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                {{ currentUserName() }}
              </div>
              <div style="font-size:0.72rem;color:var(--accent);">● Online</div>
            </div>
          </div>
        </div>
        <app-theme-toggle />
        <button class="btn btn-icon" title="Tìm người" (click)="showFindPeople.set(true)">
          <i class="bi bi-person-plus" style="font-size:0.95rem;"></i>
        </button>
        <button class="btn btn-icon" title="Cuộc trò chuyện mới" (click)="createRoom.emit()">
          <i class="bi bi-pencil-square" style="font-size:0.95rem;"></i>
        </button>
      </div>

      <!-- Search -->
      <div class="search-wrapper">
        <i class="bi bi-search search-icon"></i>
        <input
          type="text"
          class="form-control"
          style="background:var(--bg-surface-2);border-color:transparent;font-size:0.8125rem;"
          placeholder="Tìm kiếm..."
          [(ngModel)]="searchQuery"
        >
      </div>
    </div>

    <!-- Tabs -->
    <div class="sidebar-tabs">
      @for (tab of tabs; track tab.key) {
        <button
          class="tab-btn"
          [class.active]="activeTab() === tab.key"
          (click)="activeTab.set(tab.key)"
        >
          {{ tab.label }}
          @if (tab.key === 'unread' && unreadCount() > 0) {
            <span class="badge bg-primary ms-1">{{ unreadCount() }}</span>
          }
        </button>
      }
    </div>

    <!-- Room List -->
    <div class="room-list">
      @if (loading()) {
        <app-skeleton-loader type="room" [count]="7" />
      } @else if (filteredRooms().length === 0) {
        <div style="padding:2rem 1rem;text-align:center;">
          <i class="bi bi-chat-dots" style="font-size:2rem;color:var(--text-muted);display:block;margin-bottom:0.75rem;opacity:0.5;"></i>
          <div style="font-size:0.8125rem;color:var(--text-muted);">
            {{ searchQuery ? 'Không tìm thấy kết quả' : 'Chưa có cuộc trò chuyện nào' }}
          </div>
          @if (!searchQuery) {
            <button class="btn btn-primary mt-3" style="font-size:0.8125rem;padding:0.5rem 1rem;justify-content:center;" (click)="createRoom.emit()">
              <i class="bi bi-plus me-1"></i>Tạo chat mới
            </button>
          }
        </div>
      } @else {
        @for (room of filteredRooms(); track room.id) {
          <div
            class="room-item"
            [class.active]="activeRoomId() === room.id"
            (click)="selectRoom(room)"
          >
            <div style="position:relative;flex-shrink:0;">
              @if (getRoomAvatar(room) === null) {
                <app-avatar [name]="getRoomName(room)" size="md" [showStatus]="room.type === 0"></app-avatar>
              } @else {
                <app-avatar [user]="getRoomOtherUser(room)" size="md" [showStatus]="room.type === 0"></app-avatar>
              }
            </div>

            <div class="room-info">
              <div class="room-name">{{ getRoomName(room) }}</div>
              <div class="room-last-msg">
                {{ getLastMessagePreview(room) }}
              </div>
            </div>

            <div class="room-meta">
              <div class="room-time">{{ formatTime(room.lastMessage?.createdAt) }}</div>
              @if ((room.unreadCount ?? 0) > 0) {
                <span class="badge bg-primary">{{ room.unreadCount }}</span>
              }
            </div>
          </div>
        }
      }
    </div>

    <!-- Find People Modal -->
    @if (showFindPeople()) {
      <div class="find-people-overlay" (click)="closeFindPeople($event)">
        <div class="find-people-modal" (click)="$event.stopPropagation()">
          <div class="find-people-header">
            <i class="bi bi-person-plus" style="color:var(--primary);font-size:1.1rem;"></i>
            <h6>Tìm người & bắt đầu trò chuyện</h6>
            <button class="btn btn-icon ms-auto" (click)="showFindPeople.set(false)">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
          <div style="padding:0.75rem 1.25rem;border-bottom:1px solid var(--border-color);">
            <div class="search-wrapper">
              <i class="bi bi-search search-icon"></i>
              <input
                type="text"
                class="form-control"
                style="background:var(--bg-surface-2);border-color:transparent;"
                placeholder="Tìm theo tên hoặc email..."
                [(ngModel)]="peopleQuery"
                (input)="onPeopleSearch()"
                autofocus
              >
            </div>
          </div>
          <div class="find-people-results">
            @if (searchingPeople()) {
              <div style="padding:1.5rem;text-align:center;color:var(--text-muted);">
                <span class="spinner-border spinner-border-sm me-2"></span>Đang tìm...
              </div>
            } @else if (peopleResults().length === 0 && peopleQuery.trim().length >= 2) {
              <div style="padding:1.5rem;text-align:center;color:var(--text-muted);font-size:0.875rem;">
                <i class="bi bi-person-x" style="display:block;font-size:2rem;opacity:0.4;margin-bottom:0.5rem;"></i>
                Không tìm thấy người dùng
              </div>
            } @else if (peopleQuery.trim().length < 2) {
              <div style="padding:1.5rem;text-align:center;color:var(--text-muted);font-size:0.8125rem;">
                Nhập ít nhất 2 ký tự để tìm kiếm
              </div>
            } @else {
              @for (user of peopleResults(); track user.id) {
                <div class="find-people-item">
                  <app-avatar [user]="user" size="md" [showStatus]="user.isOnline"></app-avatar>
                  <div class="find-people-info">
                    <div class="find-name">{{ getFullName(user) }}</div>
                    <div class="find-email">{{ user.email }}</div>
                  </div>
                  <button
                    class="btn btn-primary"
                    style="font-size:0.8rem;padding:0.4rem 0.875rem;"
                    [disabled]="startingChat()"
                    (click)="startChat(user)"
                  >
                    @if (startingChat()) {
                      <span class="spinner-border spinner-border-sm"></span>
                    } @else {
                      <i class="bi bi-chat me-1"></i>Nhắn tin
                    }
                  </button>
                </div>
              }
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class ChatListComponent implements OnInit {
  @Output() roomSelected = new EventEmitter<number>();
  @Output() createRoom = new EventEmitter<void>();
  @Output() closeSidebar = new EventEmitter<void>();

  private chatSvc = inject(ChatService);
  private authSvc = inject(AuthService);
  private userSvc = inject(UserService);
  private router = inject(Router);
  private titleSvc = inject(Title);

  constructor() {
    effect(() => {
      const count = this.unreadCount();
      this.titleSvc.setTitle(count > 0 ? `(${count}) Chat` : 'Chat');
    });
  }

  searchQuery = '';
  loading = signal(true);
  activeTab = signal<TabType>('all');
  activeRoomId = signal<number | null>(null);

  showFindPeople = signal(false);
  peopleQuery = '';
  peopleResults = signal<User[]>([]);
  searchingPeople = signal(false);
  startingChat = signal(false);

  private peopleSearch$ = new Subject<string>();

  tabs = [
    { key: 'all' as TabType, label: 'Tất cả' },
    { key: 'groups' as TabType, label: 'Nhóm' },
    { key: 'unread' as TabType, label: 'Chưa đọc' },
  ];

  rooms$ = this.chatSvc.rooms$;
  currentUser = this.authSvc.currentUser;

  currentUserName = computed(() => {
    const u = this.currentUser();
    if (!u) return '';
    const name = getUserFullName(u);
    return name || u.email || 'Người dùng';
  });

  unreadCount = computed(() => {
    const rooms = this.chatSvc['roomsSubject'].getValue();
    return rooms.filter(r => (r.unreadCount ?? 0) > 0).length;
  });

  filteredRooms = computed(() => {
    const rooms = this.chatSvc['roomsSubject'].getValue();
    let list = [...rooms];

    if (this.activeTab() === 'groups') list = list.filter(r => r.type === 1);
    else if (this.activeTab() === 'unread') list = list.filter(r => (r.unreadCount ?? 0) > 0);

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(r => this.getRoomName(r).toLowerCase().includes(q));
    }
    return list;
  });

  ngOnInit() {
    this.chatSvc.getRooms().subscribe({ complete: () => this.loading.set(false) });

    const match = this.router.url.match(/\/chat\/(\d+)/);
    if (match) this.activeRoomId.set(parseInt(match[1], 10));

    this.peopleSearch$.pipe(
      debounceTime(300),
      switchMap(q => {
        if (q.trim().length < 2) {
          this.peopleResults.set([]);
          this.searchingPeople.set(false);
          return [];
        }
        this.searchingPeople.set(true);
        return this.userSvc.searchUsers(q);
      })
    ).subscribe({
      next: (res) => {
        const me = this.authSvc.currentUser();
        const results = (res.data ?? []).filter(u => u.id !== me?.id);
        this.peopleResults.set(results);
        this.searchingPeople.set(false);
      },
      error: () => {
        this.peopleResults.set([]);
        this.searchingPeople.set(false);
      }
    });
  }

  onPeopleSearch() {
    this.peopleSearch$.next(this.peopleQuery);
  }

  closeFindPeople(e: MouseEvent) {
    if ((e.target as HTMLElement).classList.contains('find-people-overlay')) {
      this.showFindPeople.set(false);
    }
  }

  startChat(user: User) {
    this.startingChat.set(true);
    this.chatSvc.createRoom({ type: 0, memberIds: [user.id] }).subscribe({
      next: (res) => {
        const roomId = res.data?.id;
        this.startingChat.set(false);
        this.showFindPeople.set(false);
        if (roomId) {
          this.activeRoomId.set(roomId);
          this.roomSelected.emit(roomId);
          this.router.navigate(['/chat', roomId]);
        }
      },
      error: () => {
        this.startingChat.set(false);
      }
    });
  }

  getFullName(user: User): string {
    return getUserFullName(user);
  }

  selectRoom(room: Room) {
    this.activeRoomId.set(room.id);
    this.roomSelected.emit(room.id);
  }

  getRoomName(room: Room): string {
    if (room.type === 1) return room.name ?? 'Nhóm';
    const other = this.getRoomOtherUser(room);
    return other ? getUserFullName(other) : `Phòng ${room.id}`;
  }

  getRoomOtherUser(room: Room): User | undefined {
    const me = this.authSvc.currentUser();
    return room.members?.find(m => m.id !== me?.id);
  }

  getRoomAvatar(room: Room): null | string {
    if (room.type === 0) return null;
    return null;
  }

  getLastMessagePreview(room: Room): string {
    const msg = room.lastMessage;
    if (!msg) return 'Bắt đầu cuộc trò chuyện...';
    if (msg.type === 1) return '📷 Hình ảnh';
    if (msg.type === 2) return '📎 Tệp đính kèm';
    return msg.content?.slice(0, 40) + (msg.content?.length > 40 ? '...' : '');
  }

  formatTime(dateStr?: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHrs = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return 'vừa xong';
    if (diffMin < 60) return `${diffMin} phút`;
    if (diffHrs < 24) return `${diffHrs} giờ`;
    if (diffDays < 7) return `${diffDays} ngày`;
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  }
}
