import { Routes } from '@angular/router';
import { ChatLayoutComponent } from './chat-layout/chat-layout.component';

export const chatRoutes: Routes = [
  {
    path: '',
    component: ChatLayoutComponent,
    children: [
      {
        path: ':id',
        loadComponent: () => import('./chat-room/chat-room.component').then(m => m.ChatRoomComponent),
      },
    ],
  },
];
