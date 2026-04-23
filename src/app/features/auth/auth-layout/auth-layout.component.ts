import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <div class="auth-wrapper">
      <!-- Left illustration -->
      <div class="auth-illustration">
        <div class="text-center" style="position: relative; z-index: 1;">
          <div class="mb-4">
            <div style="width:80px;height:80px;background:rgba(255,255,255,0.2);border-radius:20px;display:flex;align-items:center;justify-content:center;margin:0 auto;font-size:2.5rem;">
              💬
            </div>
          </div>
          <h1 style="font-size:2rem;font-weight:800;color:#fff;margin-bottom:0.75rem;font-family:'Plus Jakarta Sans',sans-serif;">
            ChatApp
          </h1>
          <p style="color:rgba(255,255,255,0.8);font-size:1rem;max-width:280px;line-height:1.6;">
            Kết nối mọi người, chia sẻ mọi khoảnh khắc — nhanh chóng và an toàn.
          </p>

          <div style="margin-top:3rem;display:flex;flex-direction:column;gap:1rem;max-width:280px;margin-left:auto;margin-right:auto;">
            @for (feat of features; track feat.icon) {
              <div style="display:flex;align-items:center;gap:0.875rem;background:rgba(255,255,255,0.12);padding:0.875rem 1.125rem;border-radius:12px;text-align:left;">
                <div style="width:36px;height:36px;background:rgba(255,255,255,0.2);border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:1.1rem;">
                  {{ feat.icon }}
                </div>
                <div>
                  <div style="color:#fff;font-weight:600;font-size:0.875rem;">{{ feat.title }}</div>
                  <div style="color:rgba(255,255,255,0.7);font-size:0.775rem;">{{ feat.desc }}</div>
                </div>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- Right form panel -->
      <div class="auth-form-panel">
        <div class="auth-card">
          <div class="auth-brand">
            <div class="brand-icon"><i class="bi bi-chat-dots-fill"></i></div>
            <span class="brand-name">ChatApp</span>
          </div>
          <router-outlet />
        </div>
      </div>
    </div>
  `,
})
export class AuthLayoutComponent {
  features = [
    { icon: '⚡', title: 'Thời gian thực', desc: 'Tin nhắn tức thì, không trễ lag' },
    { icon: '🔒', title: 'Bảo mật cao', desc: 'Mã hóa end-to-end JWT' },
    { icon: '👥', title: 'Nhóm linh hoạt', desc: 'Chat cá nhân & nhóm dễ dàng' },
  ];
}
