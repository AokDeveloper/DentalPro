import { Component } from '@angular/core';
import { NgFor } from '@angular/common';
import { RouterModule } from '@angular/router';

import { PageHeaderComponent } from '../../shared/page-header/page-header.component';

/**
 * Yönetici Paneli: bütün kullanıcıları etkileyen ayarlar. Her ayar menüde ayrı bir bölümdür.
 * Yeni bölüm için buraya bir satır, app-routing.module.ts içindeki admin rotasına bir alt rota eklenir.
 */
@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [NgFor, RouterModule, PageHeaderComponent],
  template: `
    <ol-page-header title="Yönetici Paneli" subtitle="Buradaki değişiklikler bütün kullanıcılarda görünür."></ol-page-header>
    <div class="layout">
      <nav aria-label="Panel bölümleri">
        <a *ngFor="let section of sections" [routerLink]="section.path" routerLinkActive="active" ariaCurrentWhenActive="page">
          <i class="pi {{ section.icon }}" aria-hidden="true"></i>{{ section.label }}
        </a>
      </nav>
      <div class="content"><router-outlet></router-outlet></div>
    </div>
  `,
  styleUrl: './admin.component.scss'
})
export class AdminComponent {
  /** Hasta formundaki sırayla */
  readonly sections = [
    { path: 'supervisors', label: 'Danışman hocalar', icon: 'pi-users' },
    { path: 'categories', label: 'Etiket kategorileri', icon: 'pi-tags' }
  ];
}
