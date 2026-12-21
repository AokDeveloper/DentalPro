import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MessageService } from 'primeng/api';

import { parseLocalDate } from '../../../core/utils/date-time';
import { PlannerEvent, PlannerService } from '../../planner/services/planner.service';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';

const DAY_MS = 86400000;

/** Ana sayfadaki "Açık görevler" kartı: planlayıcıdaki tamamlanmamış görevler, buradan tamamlanabilir */
@Component({
  selector: 'app-open-tasks',
  standalone: true,
  imports: [CommonModule, RouterModule, EmptyStateComponent],
  templateUrl: './open-tasks.component.html',
  styleUrl: './open-tasks.component.scss',
  host: { class: 'ol-panel', role: 'region', 'aria-labelledby': 'dash-tasks' }
})
export class OpenTasksComponent implements OnInit {

  tasks: PlannerEvent[] = [];
  tasksLoading = true;
  completing = new Set<string>();

  constructor(private plannerService: PlannerService, private messageService: MessageService) {}

  ngOnInit() {
    this.plannerService.getOpenTasks().subscribe({
      next: tasks => { this.tasks = [...tasks].sort((a, b) => a.end.localeCompare(b.end)); this.tasksLoading = false; },
      error: () => { this.tasksLoading = false; }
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
      },
      error: () => {
        this.completing.delete(id);
        this.messageService.add({ severity: 'error', summary: 'Görev güncellenemedi', detail: 'Bir sorun oluştu, biraz sonra tekrar deneyin.' });
      }
    });
  }
}
