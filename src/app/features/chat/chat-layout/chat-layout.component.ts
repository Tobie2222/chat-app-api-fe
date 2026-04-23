import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router, ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { ChatService } from '../../../core/services/chat.service';
import { SocketService } from '../../../core/services/socket.service';
import { MessageService } from '../../../core/services/message.service';
import { AuthService } from '../../../core/services/auth.service';
import { ChatListComponent } from '../chat-list/chat-list.component';
import { CreateRoomComponent } from '../create-room/create-room.component';

@Component({
  selector: 'app-chat-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, ChatListComponent, CreateRoomComponent],
  template: `
    <div class="chat-app">
      <!-- Sidebar -->
      <div class="chat-sidebar" [class.sidebar-open]="sidebarOpen()">
        <app-chat-list
          (roomSelected)="onRoomSelected($event)"
          (createRoom)="showCreateRoom.set(true)"
          (closeSidebar)="sidebarOpen.set(false)"
        />
      </div>

      <!-- Mobile overlay -->
      @if (sidebarOpen()) {
        <div
          style="position:fixed;inset:0;background:rgba(0,0,0,0.4);z-index:99;"
          (click)="sidebarOpen.set(false)"
        ></div>
      }

      <!-- Main chat area -->
      <div class="chat-main">
        <router-outlet />
        <!-- Default empty state when no room selected -->
      </div>

      <!-- Create Room Modal -->
      @if (showCreateRoom()) {
        <app-create-room
          (close)="showCreateRoom.set(false)"
          (created)="onRoomCreated($event)"
        />
      }
    </div>
  `,
})
export class ChatLayoutComponent implements OnInit, OnDestroy {
  private chatSvc = inject(ChatService);
  private socketSvc = inject(SocketService);
  private msgSvc = inject(MessageService);
  private auth = inject(AuthService);
  private router = inject(Router);

  sidebarOpen = signal(false);
  showCreateRoom = signal(false);

  private subs = new Subscription();

  ngOnInit() {
    this.chatSvc.getRooms().subscribe();
    this.socketSvc.connect();

    this.subs.add(
      this.socketSvc.onNewMessage$.subscribe(msg => {
        this.msgSvc.addMessageToRoom(msg.roomId, msg);
        this.chatSvc.bumpRoom(msg.roomId, msg);
      })
    );
  }

  onRoomSelected(roomId: number) {
    this.router.navigate(['/chat', roomId]);
    this.sidebarOpen.set(false);
  }

  onRoomCreated(roomId: number) {
    this.showCreateRoom.set(false);
    this.router.navigate(['/chat', roomId]);
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
    this.socketSvc.disconnect();
  }
}
