import { Component, Input } from '@angular/core';
import { NgIf } from '@angular/common';
import { APPOINTMENT_STATUS_LABELS, AppointmentStatus } from '../../core/models/appointment';

const STATUS_KEYS: Record<AppointmentStatus, string> = {
  [AppointmentStatus.Planned]: 'planned',
  [AppointmentStatus.Completed]: 'completed',
  [AppointmentStatus.Cancelled]: 'cancelled',
  [AppointmentStatus.NoShow]: 'noshow'
};

/**
 * Randevu durumu: braket içinde durum renginde lastik halkası ve durum adı.
 * Renk tek başına anlam taşımaz; yanında her zaman durum adı yazılır (markerOnly hariç, o zaman title ile).
 */
@Component({
  selector: 'ol-status-badge',
  standalone: true,
  imports: [NgIf],
  template: `
    <span class="bracket" aria-hidden="true" *ngIf="!labelOnly"><span class="ring"></span></span>
    <span class="label" *ngIf="!markerOnly">{{ label }}</span>
  `,
  styles: [`
    :host { display: inline-flex; align-items: center; gap: .5rem; white-space: nowrap; --c: var(--ol-status-planned); --t: var(--ol-status-planned-text); }
    :host(.completed) { --c: var(--ol-status-completed); --t: var(--ol-status-completed-text); }
    :host(.noshow) { --c: var(--ol-status-noshow); --t: var(--ol-status-noshow-text); }
    :host(.cancelled) { --c: var(--ol-status-cancelled); --t: var(--ol-status-cancelled-text); }
    .bracket { flex: none; width: 22px; height: 22px; box-sizing: border-box; border-radius: 5px; display: flex; align-items: center; justify-content: center;
      background: var(--ol-bracket-bg); border: 1.5px solid var(--ol-bracket-border); }
    :host(.active) .bracket { background: var(--ol-primary-strong); border: 2px solid var(--ol-ink); }
    .ring { width: 10px; height: 10px; box-sizing: border-box; border-radius: 50%; border: 2.5px solid var(--c); background: var(--ol-bracket-ring-bg); }
    .label { font-size: .93rem; font-weight: 600; color: var(--t); }
  `],
  host: {
    '[class.completed]': "key === 'completed'",
    '[class.noshow]': "key === 'noshow'",
    '[class.cancelled]': "key === 'cancelled'",
    '[class.active]': 'active',
    '[attr.title]': 'markerOnly ? label : null',
    '[attr.role]': 'markerOnly ? "img" : null',
    '[attr.aria-label]': 'markerOnly ? label : null'
  }
})
export class StatusBadgeComponent {
  /** Durum bilinmiyorsa (eski kayıt) planlandı sayılır */
  @Input() status?: AppointmentStatus | null;
  /** Sadece braket (satır başındaki işaret); durum adı title ile okunur */
  @Input() markerOnly = false;
  /** Sadece renkli durum adı (braket başka yerde çizildiyse) */
  @Input() labelOnly = false;
  /** Seçili veya sıradaki randevu: braket koyu çerçeveli */
  @Input() active = false;

  get key(): string {
    return STATUS_KEYS[this.status ?? AppointmentStatus.Planned] ?? 'planned';
  }

  get label(): string {
    return APPOINTMENT_STATUS_LABELS[this.status ?? AppointmentStatus.Planned] ?? APPOINTMENT_STATUS_LABELS[AppointmentStatus.Planned];
  }
}
