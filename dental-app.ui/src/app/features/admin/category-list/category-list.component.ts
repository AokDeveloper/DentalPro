import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable, tap } from 'rxjs';
import { ButtonModule } from 'primeng/button';

import { Category, SubCategory } from '../../../core/models/patients/category';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { RowAction, RowActionsComponent } from '../../../shared/row-actions/row-actions.component';
import { NameEditorComponent } from '../name-editor/name-editor.component';
import { AdminSectionComponent } from '../section/section.component';
import { CategoryService } from '../services/category.service';
import { ManagedRowService } from '../services/managed-row.service';

interface ItemRow extends SubCategory {
  actions: RowAction[];
}

interface CategoryRow extends Omit<Category, 'items'> {
  items: ItemRow[];
  actions: RowAction[];
}

/** Yönetici Paneli bölümü: etiket kategorileri ve altlarındaki, hastalara verilen alt kategoriler */
@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [CommonModule, ButtonModule, EmptyStateComponent, RowActionsComponent, NameEditorComponent, AdminSectionComponent],
  templateUrl: './category-list.component.html',
  styleUrls: ['../section/section-list.scss', './category-list.component.scss']
})
export class CategoryListComponent implements OnInit {

  /** İlk yükleme bitene kadar null */
  categories: Category[] | null = null;
  rows: CategoryRow[] = [];
  loadError = false;

  showPassive = false;
  passiveCount = 0;

  /** Açık olan ad yazma satırı: "new", "add:<kategori>" ya da "rename:<kayıt>". Aynı anda en fazla biri açıktır. */
  editing: string | null = null;
  /** Ad yazma satırının kaydetme işi, satır açılırken belirlenir */
  save!: (name: string) => Observable<unknown>;

  constructor(private categoryService: CategoryService, private managedRows: ManagedRowService) {}

  ngOnInit() {
    this.load();
  }

  load(then?: () => void) {
    this.loadError = false;
    this.categoryService.getAll().subscribe({
      next: categories => {
        this.categories = categories;
        this.passiveCount = categories.reduce((n, c) => n + (c.isActive ? 0 : 1) + c.items.filter(i => !i.isActive).length, 0);
        if (!this.passiveCount) this.showPassive = false;
        this.buildRows();
        then?.();
      },
      error: () => this.loadError = true
    });
  }

  buildRows() {
    this.rows = (this.categories ?? [])
      .filter(c => c.isActive || this.showPassive)
      .map(c => ({
        ...c,
        actions: this.actionsFor(c, true),
        items: c.items
          .filter(i => i.isActive || this.showPassive)
          .map(i => ({ ...i, actions: this.actionsFor(i, false) }))
      }));
  }

  trackById(_: number, row: { id: string }): string {
    return row.id;
  }

  // ---------- Ekleme ve ad değiştirme ----------

  addCategory() {
    // Hastalara alt kategoriler verildiği için kayıttan sonra doğrudan onları yazma satırı açılır
    this.save = name => this.categoryService.create(name).pipe(tap((id: string) => this.load(() => this.addItem(id))));
    this.editing = 'new';
  }

  addItem(categoryId: string) {
    this.save = name => this.categoryService.create(name, categoryId).pipe(tap(() => this.load()));
    this.editing = 'add:' + categoryId;
  }

  private rename(id: string, oldName: string) {
    this.save = name => this.categoryService.rename(id, name).pipe(
      this.managedRows.notifyRenamed(oldName, name),
      tap(() => this.load())
    );
    this.editing = 'rename:' + id;
  }

  private actionsFor(row: Category | SubCategory, isCategory: boolean): RowAction[] {
    const patientCount = 'patientCount' in row ? row.patientCount : 0;
    return this.managedRows.actions({
      name: row.name,
      isActive: row.isActive,
      rename: () => this.rename(row.id, row.name),
      setActive: isActive => this.categoryService.setActive(row.id, isActive),
      confirmHeader: isCategory ? 'Kategoriyi pasife al' : 'Alt kategoriyi pasife al',
      confirmMessage: `“${row.name}”${isCategory ? ' ve altındaki etiketler' : ''} hasta formunda artık seçilemez.`
        + (patientCount ? ` Etiketi taşıyan ${patientCount} hastada olduğu gibi kalır.` : ' Hastalara verilmiş etiketler silinmez.'),
      passiveNote: 'Hastalara verilmiş etiketler duruyor.',
      changed: () => this.load()
    });
  }
}
