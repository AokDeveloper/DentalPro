import { Component } from '@angular/core';

import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { CategoryListComponent } from './category-list/category-list.component';

/** Yönetici Paneli: bütün kullanıcıları etkileyen ayarlar. Her ayar kendi bölümüdür, yenileri altına eklenir. */
@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [PageHeaderComponent, CategoryListComponent],
  template: `
    <div class="ol-form-page">
      <ol-page-header title="Yönetici Paneli" subtitle="Buradaki değişiklikler bütün kullanıcılarda görünür."></ol-page-header>
      <app-category-list></app-category-list>
    </div>
  `
})
export class AdminComponent { }
