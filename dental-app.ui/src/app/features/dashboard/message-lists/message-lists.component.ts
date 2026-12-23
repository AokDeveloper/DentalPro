import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { Appointment, AppointmentMessageType, FirstMessageReason } from '../../../core/models/appointment';
import { dayBeforeMessage, firstMessagePending, messageOpenedAt } from '../../../core/utils/appointment-messages';
import { isSameDay, toLocalIso, toTimeLabel } from '../../../core/utils/date-time';
import { mediaQuery, PHONE_QUERY } from '../../../core/utils/media';
import { onReturn } from '../../../core/utils/resume';
import { AppointmentService } from '../../appointments/services/appointment.service';
import { WhatsAppActionComponent } from '../../appointments/whatsapp-action/whatsapp-action.component';
import { LoadErrorComponent } from '../../../shared/load-error/load-error.component';

type ListKey = 'first' | 'tomorrow';

interface MessageList {
  key: ListKey;
  title: string;
  /** Liste boşken yazan metin */
  empty: string;
  items: Appointment[];
}

const OPEN_KEY = 'messageListsOpen';

/**
 * Ana sayfada WhatsApp mesajlarının iki ayrı takip listesi:
 * randevusu oluşturulmuş ama ilk mesajı gönderilmemiş hastalar ve randevusuna bir gün kalan hastalar.
 */
@Component({
  selector: 'app-message-lists',
  standalone: true,
  imports: [CommonModule, LoadErrorComponent, WhatsAppActionComponent],
  templateUrl: './message-lists.component.html',
  styleUrl: './message-lists.component.scss'
})
export class MessageListsComponent implements OnInit, OnDestroy {

  lists: MessageList[] = [
    { key: 'first', title: 'İlk mesajı bekleyenler', empty: 'Yeni randevu verdiğiniz hasta, ilk mesajı gönderilene kadar burada durur.', items: [] },
    { key: 'tomorrow', title: 'Randevusuna bir gün kalanlar', empty: 'Yarın planlı randevu yok.', items: [] }
  ];
  loading = true;
  error = false;

  /** Telefonda listeler başlık olarak durur, dokununca açılır ve seçim hatırlanır; diğer ekranlarda hep açıktır */
  readonly isPhone = mediaQuery(PHONE_QUERY);
  private readonly open = new Set<string>((sessionStorage.getItem(OPEN_KEY) ?? '').split(','));

  private loadedAt = new Date();
  private clock?: ReturnType<typeof setInterval>;

  constructor(private appointmentService: AppointmentService) {
    onReturn(() => { if (!this.openedHere) this.load(true); });
  }

  ngOnInit() {
    this.load();
    this.clock = setInterval(() => this.reloadOnNewDay(), 60000);
  }

  ngOnDestroy() {
    if (this.clock) clearInterval(this.clock);
  }

  /** quiet: listeler yerinde dururken arkada yenilenir, yenilenemezse eskisi kalır */
  load(quiet = false) {
    quiet &&= !this.error && !this.loading;
    this.loadedAt = new Date();
    this.loading ||= this.error;
    this.error = false;
    this.appointmentService.getMessages().subscribe({
      next: ({ firstMessages, tomorrow }) => {
        // Yarınki randevunun ilk mesajı da bekliyorsa hasta iki listede birden görünür;
        // aynı nesne kullanılır ki birinden gönderilince ikisi de güncellensin
        const byId = new Map(firstMessages.map(a => [a.id, a]));
        this.lists[0].items = firstMessages;
        this.lists[1].items = tomorrow.map(a => byId.get(a.id) ?? a);
        this.loading = false;
      },
      error: () => { this.error = !quiet; this.loading = false; }
    });
  }

  /** Hata iki listede birden yazar, ikisi için tek istek yeter */
  retry() {
    if (this.error) this.load();
  }

  /** Listeler yüklendikten sonra buradan mesaj açıldıysa satırı yerinde kalmalı, işaret geri alınabilsin */
  private get openedHere(): boolean {
    const loadedAt = toLocalIso(this.loadedAt);
    return this.lists.some(list => list.items.some(a => (messageOpenedAt(a, this.typeOf(list, a)) ?? '') > loadedAt));
  }

  /** Uygulama gece boyunca açık kaldıysa "yarın" değişmiştir. Aynı gün içinde liste yerinde kalır, işaret geri alınabilsin. */
  @HostListener('document:visibilitychange')
  reloadOnNewDay() {
    if (document.visibilityState === 'visible' && !isSameDay(this.loadedAt, new Date())) this.load();
  }

  /** Yüklenemediyse kapalı liste de açık durur ki hata görünsün */
  isOpen(list: MessageList): boolean {
    return this.error || !this.isPhone() || this.open.has(list.key);
  }

  toggle(list: MessageList) {
    if (!this.open.delete(list.key)) this.open.add(list.key);
    sessionStorage.setItem(OPEN_KEY, [...this.open].join(','));
  }

  /** Listedeki satırın düğmesi hangi mesajı açar */
  typeOf(list: MessageList, app: Appointment): AppointmentMessageType {
    return list.key === 'first' ? AppointmentMessageType.First : dayBeforeMessage(app);
  }

  actionLabel(list: MessageList, app: Appointment): string {
    return this.typeOf(list, app) === AppointmentMessageType.First ? 'Bildir' : 'Hatırlat';
  }

  waiting(list: MessageList): number {
    return list.items.filter(a => list.key === 'first' ? firstMessagePending(a) : !messageOpenedAt(a, dayBeforeMessage(a))).length;
  }

  /** Başlığın sağındaki kısa durum: bekleyen sayısı, hepsi bittiyse "Tamam", liste boşsa "Yok" */
  countLabel(list: MessageList): string {
    if (this.loading) return '…';
    if (this.error) return '–';
    return String(this.waiting(list) || (list.items.length ? 'Tamam' : 'Yok'));
  }

  /** Adın altındaki satır: ilk listede randevunun zamanı, ikincide yalnızca hatırlatmadan farklı bir durum varsa o */
  detail(list: MessageList, app: Appointment): string {
    const moved = app.firstMessageReason === FirstMessageReason.Moved;
    if (list.key === 'first') return this.whenLabel(app) + (moved ? ', saati değişti' : '');
    if (!firstMessagePending(app)) return '';
    return moved ? 'Saati değişti, henüz bildirilmedi' : 'İlk mesajı da bekliyor';
  }

  timeOf(app: Appointment): string {
    return toTimeLabel(new Date(app.date));
  }

  /** "Yarın, 14:30" ya da "28 Aralık Pazartesi, 14:30" */
  private whenLabel(app: Appointment): string {
    const date = new Date(app.date);
    const today = new Date();
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const day = isSameDay(date, today) ? 'Bugün' : isSameDay(date, tomorrow) ? 'Yarın'
      : date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
    return `${day}, ${this.timeOf(app)}`;
  }

  byId(_index: number, app: Appointment): string {
    return app.id;
  }
}
