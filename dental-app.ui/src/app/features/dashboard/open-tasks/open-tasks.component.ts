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
      next: tasks => { this.tasks = [...tasks].sort((a, b) => a.start.localeCompare(b.start)); this.tasksLoading = false; },
      error: () => { this.tasksLoading = false; }
    });
  }

  private daysFromToday(task: PlannerEvent): number {
    const day = parseLocalDate(task.start.slice(0, 10));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((day.getTime() - today.getTime()) / DAY_MS);
  }

  /** Görevin günü bugüne göre: "Bugün", "Yarın", "2 gün gecikti" ya da tarih */
  dueLabel(task: PlannerEvent): string {
    const diff = this.daysFromToday(task);
    const time = task.allDay ? '' : ', ' + task.start.slice(11, 16);
    if (diff < 0) return `${-diff} gün gecikti`;
    if (diff === 0) return 'Bugün' + time;
    if (diff === 1) return 'Yarın' + time;
    return parseLocalDate(task.start.slice(0, 10)).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' }) + time;
  }

  isOverdue(task: PlannerEvent): boolean {
    return this.daysFromToday(task) < 0;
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
