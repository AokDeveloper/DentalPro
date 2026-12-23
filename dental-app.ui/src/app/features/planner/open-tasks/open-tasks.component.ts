import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';

import { parseLocalDate } from '../../../core/utils/date-time';
import { mediaQuery, PHONE_QUERY } from '../../../core/utils/media';
import { onReturn } from '../../../core/utils/resume';
import { PlannerEvent, PlannerService } from '../services/planner.service';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadErrorComponent } from '../../../shared/load-error/load-error.component';

const DAY_MS = 86400000;

/**
 * "Açık görevler" kartı: planlayıcıdaki tamamlanmamış görevler, buradan tamamlanabilir.
 * Ana sayfada ilk 6 görev ve planlayıcıya bağlantı; planlayıcıda hepsi, göreve basınca düzenleme açılır.
 */
@Component({
  selector: 'app-open-tasks',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonModule, EmptyStateComponent, LoadErrorComponent],
  templateUrl: './open-tasks.component.html',
  styleUrl: './open-tasks.component.scss',
  host: { class: 'ol-panel', role: 'region', '[attr.aria-labelledby]': 'headingId', '[class.on-home]': '!inPlanner' }
})
export class OpenTasksComponent implements OnInit {

  /** Planlayıcı ekranındaysa: tüm görevler, "Görev ekle" düğmesi, göreve basınca düzenleme */
  @Input() inPlanner = false;
  @Output() add = new EventEmitter<void>();
  @Output() edit = new EventEmitter<PlannerEvent>();
  /** Bir görev buradan tamamlandı (takvim yenilensin) */
  @Output() completed = new EventEmitter<PlannerEvent>();

  readonly headingId = 'open-tasks-' + Math.random().toString(36).slice(2, 8);
  readonly emptyText = 'Planlayıcıya eklediğiniz görevler tamamlanana kadar burada durur.';
  readonly isPhone = mediaQuery(PHONE_QUERY);
  tasks: PlannerEvent[] = [];
  tasksLoading = true;
  error = false;
  completing = new Set<string>();

  constructor(private plannerService: PlannerService, private messageService: MessageService) {
    onReturn(() => this.reload(true));
  }

  get limit(): number {
    return this.inPlanner ? this.tasks.length : 6;
  }

  ngOnInit() {
    this.reload();
  }

  /** quiet: liste yerinde dururken arkada yenilenir, yenilenemezse eskisi kalır */
  reload(quiet = false) {
    quiet &&= !this.error && !this.tasksLoading;
    this.tasksLoading ||= this.error;
    this.error = false;
    this.plannerService.getOpenTasks().subscribe({
      next: tasks => { this.tasks = [...tasks].sort((a, b) => a.end.localeCompare(b.end)); this.tasksLoading = false; },
      error: () => { this.error = !quiet; this.tasksLoading = false; }
    });
  }

  /** Görevin son günü; tüm gün kayıtlarında bitiş ertesi gün 00:00 olduğu için bir gün geri alınır (planlayıcıdaki gibi) */
  private dueDay(task: PlannerEvent): Date {
    const day = parseLocalDate(task.end.slice(0, 10));
    if (task.allDay) day.setDate(day.getDate() - 1);
    return day;
  }

  /** Görevin son günü bugüne göre: "Bugün", "Yarın", "2 gün gecikti" ya da tarih */
  dueLabel(task: PlannerEvent): string {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = this.dueDay(task);
    const diff = Math.round((due.getTime() - today.getTime()) / DAY_MS);
    const time = task.allDay ? '' : ', ' + task.end.slice(11, 16);
    if (this.isOverdue(task)) return diff < 0 ? `${-diff} gün gecikti` : 'Gecikti' + time;
    if (diff === 0) return 'Bugün' + time;
    if (diff === 1) return 'Yarın' + time;
    return due.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' }) + time;
  }

  /** Bitişi geçmiş görev gecikmiş sayılır */
  isOverdue(task: PlannerEvent): boolean {
    return new Date(task.end).getTime() < Date.now();
  }

  completeTask(task: PlannerEvent) {
    if (this.completing.has(task.id)) return;
    this.completing.add(task.id);
    const { id, ...rest } = task;
    this.plannerService.update(id, { ...rest, isCompleted: true }).subscribe({
      next: () => {
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.completing.delete(id);
        this.messageService.add({ severity: 'success', summary: 'Görev tamamlandı', detail: task.title });
        this.completed.emit(task);
      },
      error: () => {
        this.completing.delete(id);
        this.messageService.add({ severity: 'error', summary: 'Görev güncellenemedi', detail: 'Bir sorun oluştu, biraz sonra tekrar deneyin.' });
      }
    });
  }
}
