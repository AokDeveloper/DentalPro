import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputSwitchModule } from 'primeng/inputswitch';

import { Category, SubCategory } from '../../../core/models/patients/category';
import { getErrorMessage } from '../../../core/utils/http-error';
import { dangerConfirmation } from '../../../shared/confirm';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadErrorComponent } from '../../../shared/load-error/load-error.component';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { RowAction, RowActionsComponent } from '../../../shared/row-actions/row-actions.component';
import { NameEditorComponent } from '../name-editor/name-editor.component';
import { CategoryService } from '../services/category.service';

interface ItemRow extends SubCategory {
  actions: RowAction[];
}

interface CategoryRow extends Omit<Category, 'items'> {
  items: ItemRow[];
  actions: RowAction[];
}

/** Hasta etiketlerinin yönetimi: kategoriler ve altlarındaki, hastalara verilen alt kategoriler */
@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    InputSwitchModule,
    EmptyStateComponent,
    LoadErrorComponent,
    PageHeaderComponent,
    RowActionsComponent,
    NameEditorComponent
  ],
  templateUrl: './category-list.component.html',
  styleUrl: './category-list.component.scss'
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

  constructor(
    private categoryService: CategoryService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService
  ) {}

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
        actions: this.actionsFor(c, c.items.reduce((n, i) => n + i.patientCount, 0), true),
        items: c.items
          .filter(i => i.isActive || this.showPassive)
          .map(i => ({ ...i, actions: this.actionsFor(i, i.patientCount, false) }))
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
      tap(() => {
        this.messageService.add({ severity: 'success', summary: 'Ad değişti', detail: `“${oldName}” artık “${name}”.` });
        this.load();
      })
    );
    this.editing = 'rename:' + id;
  }

  // ---------- Pasife ve aktife alma ----------

  private confirmPassive(row: Category | SubCategory, patientCount: number, isCategory: boolean) {
    const effect = isCategory
      ? `“${row.name}” ve altındaki etiketler hasta formunda artık seçilemez.`
      : `“${row.name}” hasta formunda artık seçilemez.`;
    const patients = patientCount && !isCategory ? ` Etiketi taşıyan ${patientCount} hastada olduğu gibi kalır.` : ' Hastalara verilmiş etiketler silinmez.';
    this.confirmationService.confirm({
      ...dangerConfirmation({
        header: isCategory ? 'Kategoriyi pasife al' : 'Alt kategoriyi pasife al',
        message: `${effect}${patients} İstediğinizde yeniden aktife alabilirsiniz.`,
        acceptLabel: 'Pasife al',
        accept: () => this.setActive(row, false)
      }),
      icon: 'pi pi-info-circle',
      acceptIcon: 'pi pi-eye-slash p-button-icon-left',
      acceptButtonStyleClass: 'ol-btn-ink'
    });
  }

  private setActive(row: Category | SubCategory, isActive: boolean) {
    this.categoryService.setActive(row.id, isActive).subscribe({
      next: () => {
        this.messageService.add(isActive
          ? { severity: 'success', summary: 'Aktife alındı', detail: `“${row.name}” hasta formunda yeniden seçilebilir.` }
          : { severity: 'success', summary: 'Pasife alındı', detail: `“${row.name}” hasta formundan kalktı. Hastalara verilmiş etiketler duruyor.` });
        this.load();
      },
      error: err => this.messageService.add({
        severity: 'error',
        summary: isActive ? 'Aktife alınamadı' : 'Pasife alınamadı',
        detail: getErrorMessage(err, 'Bir sorun oluştu, biraz sonra tekrar deneyin.'),
        life: 6000
      })
    });
  }

  private actionsFor(row: Category | SubCategory, patientCount: number, isCategory: boolean): RowAction[] {
    return [
      { label: 'Adını değiştir', icon: 'pi pi-pencil', command: () => this.rename(row.id, row.name) },
      { label: 'Pasife al', icon: 'pi pi-eye-slash', visible: row.isActive, command: () => this.confirmPassive(row, patientCount, isCategory) },
      { label: 'Aktife al', icon: 'pi pi-replay', visible: !row.isActive, command: () => this.setActive(row, true) }
    ];
  }
}
