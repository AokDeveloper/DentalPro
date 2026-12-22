import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable, tap } from 'rxjs';
import { ButtonModule } from 'primeng/button';

import { ManagedSupervisor } from '../../../core/models/supervisor';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { RowAction, RowActionsComponent } from '../../../shared/row-actions/row-actions.component';
import { NameEditorComponent } from '../name-editor/name-editor.component';
import { AdminSectionComponent } from '../section/section.component';
import { ManagedRowService } from '../services/managed-row.service';
import { ManagedSupervisorService } from '../services/managed-supervisor.service';

interface SupervisorRow extends ManagedSupervisor {
  actions: RowAction[];
}

/** Yönetici Paneli bölümü: hasta kaydında seçilen danışman hocalar */
@Component({
  selector: 'app-supervisor-list',
  standalone: true,
  imports: [CommonModule, ButtonModule, EmptyStateComponent, RowActionsComponent, NameEditorComponent, AdminSectionComponent],
  templateUrl: './supervisor-list.component.html',
  styleUrls: ['../section/section-list.scss', './supervisor-list.component.scss']
})
export class SupervisorListComponent implements OnInit {

  /** İlk yükleme bitene kadar null */
  supervisors: ManagedSupervisor[] | null = null;
  rows: SupervisorRow[] = [];
  loadError = false;

  showPassive = false;
  passiveCount = 0;

  /** Açık olan ad yazma satırı: "new" ya da danışmanın kimliği */
  editing: string | null = null;
  /** Ad yazma satırının kaydetme işi, satır açılırken belirlenir */
  save!: (name: string) => Observable<unknown>;

  constructor(private supervisorService: ManagedSupervisorService, private managedRows: ManagedRowService) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.loadError = false;
    this.supervisorService.getAll().subscribe({
      next: supervisors => {
        this.supervisors = supervisors;
        this.passiveCount = supervisors.filter(s => !s.isActive).length;
        if (!this.passiveCount) this.showPassive = false;
        this.buildRows();
      },
      error: () => this.loadError = true
    });
  }

  buildRows() {
    this.rows = (this.supervisors ?? [])
      .filter(s => s.isActive || this.showPassive)
      .map(s => ({
        ...s,
        actions: this.managedRows.actions({
          name: s.fullName,
          isActive: s.isActive,
          rename: () => this.rename(s),
          setActive: isActive => this.supervisorService.setActive(s.id, isActive),
          confirmHeader: 'Danışman hocayı pasife al',
          confirmMessage: `“${s.fullName}” hasta formunda artık seçilemez.`
            + (s.patientCount ? ` Danışmanı olduğu ${s.patientCount} hastada adı olduğu gibi kalır.` : ''),
          passiveNote: 'Danışmanı olduğu hastalarda adı duruyor.',
          changed: () => this.load()
        })
      }));
  }

  trackById(_: number, row: { id: string }): string {
    return row.id;
  }

  add() {
    this.save = name => this.supervisorService.create(name).pipe(tap(() => this.load()));
    this.editing = 'new';
  }

  private rename(supervisor: ManagedSupervisor) {
    this.save = name => this.supervisorService.rename(supervisor.id, name).pipe(
      this.managedRows.notifyRenamed(supervisor.fullName, name),
      tap(() => this.load())
    );
    this.editing = supervisor.id;
  }
}
