import { Component } from '@angular/core';
import { NgFor } from '@angular/common';
import { RouterModule } from '@angular/router';

import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { mediaQuery, PHONE_QUERY } from '../../core/utils/media';

/**
 * Yönetici Paneli: bütün kullanıcıları etkileyen ayarlar. Her ayar menüde ayrı bir bölümdür.
 * Yeni bölüm için buraya bir satır, app-routing.module.ts içindeki admin rotasına bir alt rota eklenir.
 */
@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [NgFor, RouterModule, PageHeaderComponent],
  template: `
    <ol-page-header title="Yönetici Paneli" [subtitle]="isPhone() ? 'Değişiklikler herkesi etkiler' : 'Buradaki değişiklikler bütün kullanıcıları etkiler.'"></ol-page-header>
    <div class="layout">
      <nav aria-label="Panel bölümleri">
        <a *ngFor="let section of sections" #link [routerLink]="section.path" routerLinkActive="active" ariaCurrentWhenActive="page"
           (isActiveChange)="$event && link.scrollIntoView({ block: 'nearest', inline: 'center' })">
          <i class="pi {{ section.icon }}" aria-hidden="true"></i>{{ section.label }}
        </a>
      </nav>
      <div class="content"><router-outlet></router-outlet></div>
    </div>
  `,
  styleUrl: './admin.component.scss'
})
export class AdminComponent {
  readonly isPhone = mediaQuery(PHONE_QUERY);
  readonly sections = [
    { path: 'users', label: 'Kullanıcılar', icon: 'pi-id-card' },
    { path: 'supervisors', label: 'Danışman hocalar', icon: 'pi-users' },
    { path: 'categories', label: 'Etiket kategorileri', icon: 'pi-tags' }
  ];
}
