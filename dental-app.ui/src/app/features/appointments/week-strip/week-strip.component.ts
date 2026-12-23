import { Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe, NgFor } from '@angular/common';
import { WeekDay } from '../week-board/week-board.component';

/**
 * Telefonda haftanın günleri tek sırada: seçilen günün randevuları altında listelenir, oklar önceki ve sonraki haftaya geçer.
 * Her günün altındaki tel, o günün ne kadar dolu olduğunu gösterir.
 */
@Component({
  selector: 'app-week-strip',
  standalone: true,
  imports: [NgFor, DatePipe],
  template: `
    <button type="button" class="move" aria-label="Önceki hafta" (click)="move.emit(-1)"><i class="pi pi-chevron-left" aria-hidden="true"></i></button>
    <button *ngFor="let day of days" type="button" class="day" [class.today]="day.isToday" [class.past]="day.isPast" [attr.aria-pressed]="day === selected"
            [attr.aria-label]="(day.date | date:'d MMMM EEEE':undefined:'tr') + ', ' + (day.count ? day.count + ' randevu' : 'randevu yok')" (click)="pick.emit(day)">
      <span>{{ day.date | date:'EEE':undefined:'tr' }}</span>
      <strong>{{ day.date.getDate() }}</strong>
      <span class="wire"><i [style.width.%]="day.load * 100"></i></span>
    </button>
    <button type="button" class="move" aria-label="Sonraki hafta" (click)="move.emit(1)"><i class="pi pi-chevron-right" aria-hidden="true"></i></button>
  `,
  styles: [`
    :host { display: grid; grid-template-columns: 2.5rem repeat(5, minmax(0, 1fr)) 2.5rem; margin-bottom: 1rem; }
    button { margin: 0; padding: 0; border: 0; border-radius: var(--ol-radius); background: none; color: var(--ol-text); font: inherit; }
    .move { color: var(--ol-text-secondary); }
    .day { display: flex; flex-direction: column; align-items: center; gap: .1rem; padding: .5rem .5rem .6rem; font-size: .9rem; color: var(--ol-text-secondary); }
    strong { font-size: 1.3rem; font-weight: 700; line-height: 1.25; font-variant-numeric: tabular-nums; color: var(--ol-text); }
    .past strong { color: var(--ol-text-secondary); font-weight: 600; }
    .today strong { color: var(--ol-primary); }
    .wire { width: 100%; height: 4px; margin-top: .2rem; border-radius: 2px; background: var(--ol-line); overflow: hidden; }
    i { display: block; }
    .wire i { height: 100%; border-radius: 2px; background: var(--ol-wire); }
    .day[aria-pressed='true'] {
      background: var(--ol-ink); color: var(--ol-on-ink);
      strong { color: inherit; }
      .wire { background: color-mix(in srgb, var(--ol-on-ink) 25%, transparent); }
      .wire i { background: var(--ol-chrome-accent); }
    }
  `]
})
export class WeekStripComponent {
  @Input() days: WeekDay[] = [];
  @Input() selected?: WeekDay;
  @Output() pick = new EventEmitter<WeekDay>();
  /** -1 önceki hafta, 1 sonraki hafta */
  @Output() move = new EventEmitter<number>();
}
