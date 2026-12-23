import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { CalendarModule } from 'primeng/calendar';
import { InputSwitchModule } from 'primeng/inputswitch';
import { MessageService } from 'primeng/api';
import { AppointmentService } from '../services/appointment.service';
import { APPOINTMENT_STATUS_LABELS, Appointment, AppointmentMessageType, AppointmentStatus } from '../../../core/models/appointment';
import { dayBeforeMessage, reminderDay } from '../../../core/utils/appointment-messages';
import { getErrorMessage } from '../../../core/utils/http-error';
import { atTime, endOfWeek, isSameDay, startOfWeek, toLocalDate, toLocalIso, toTimeLabel } from '../../../core/utils/date-time';
import { DAY_END, WORKDAY_SLOTS, appointmentRange, blocksTime, coversMoment } from '../../../core/utils/appointment-slots';
import { mediaQuery, PHONE_QUERY, TOUCH_QUERY } from '../../../core/utils/media';
import { onReturn } from '../../../core/utils/resume';
import { callLink, whatsAppChat } from '../../../core/utils/phone';
import { initialsOf, searchKey } from '../../../core/utils/text';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadErrorComponent } from '../../../shared/load-error/load-error.component';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge.component';
import { RowAction, RowActionsComponent } from '../../../shared/row-actions/row-actions.component';
import { DayWireComponent } from '../day-wire/day-wire.component';
import { WeekBoardComponent, WeekDay, WeekEntry } from '../week-board/week-board.component';
import { WeekStripComponent } from '../week-strip/week-strip.component';
import { MessageDialogComponent } from '../message-dialog/message-dialog.component';
import { WhatsAppActionComponent } from '../whatsapp-action/whatsapp-action.component';
import { PatientCardComponent } from '../../patients/patient-card/patient-card.component';
import { SHEET_DIALOG } from '../../../shared/sheet/phone-sheet.directive';
import { ReachedDirective } from '../../../shared/reached.directive';
import { RowTapDirective } from '../../../shared/row-tap.directive';
import { SwipeDirective } from '../../../shared/swipe.directive';

type View = 'today' | 'week' | 'all';
type ClosingStatus = AppointmentStatus.Completed | AppointmentStatus.Cancelled | AppointmentStatus.NoShow;
type RescheduleSlot = { time: string, state: 'free' | 'booked' | 'past' | 'current' };


const VIEW_KEY = 'appointmentsView';

@Component({
  selector: 'app-appointment-list',
  standalone: true,
  imports: [
    CommonModule, RouterModule, FormsModule, TableModule, ButtonModule, InputTextModule, SHEET_DIALOG, InputTextareaModule,
    CalendarModule, InputSwitchModule, PageHeaderComponent, EmptyStateComponent, LoadErrorComponent, StatusBadgeComponent, RowActionsComponent, DayWireComponent,
    WeekBoardComponent, WeekStripComponent, ReachedDirective, RowTapDirective, SwipeDirective, MessageDialogComponent, WhatsAppActionComponent, PatientCardComponent
  ],
  templateUrl: './appointment-list.component.html',
  styleUrl: './appointment-list.component.scss'
})
export class AppointmentListComponent implements OnInit, OnDestroy {

  appointments: Appointment[] = [];
  todayAppointments: Appointment[] = [];
  weeklyAppointments: Appointment[] = [];
  loading = true;
  loadError = false;

  /** Bugün, bu hafta veya tüm randevular; seçim tarayıcıda hatırlanır */
  view: View = (sessionStorage.getItem(VIEW_KEY) as View) || 'today';
  readonly isPhone = mediaQuery(PHONE_QUERY);
  readonly isTouch = mediaQuery(TOUCH_QUERY);
  /** Geniş ekranda seçili randevunun kartı listenin yanında durur; daha darda pencere olarak açılır */
  readonly isWide = mediaQuery('(min-width: 1024px)');

  /** Şu an çizgisi dakikada bir ilerler */
  now = new Date();
  private clock?: ReturnType<typeof setInterval>;

  // Bugün
  selected: Appointment | null = null;
  /** Şu an çizgisinin bugünkü listedeki yeri (bu sıradaki randevudan önce) */
  nowIndex = 0;

  // Bu hafta
  weekDays: WeekDay[] = [];
  weekStart = startOfWeek(new Date());
  weekEnd = endOfWeek(new Date());
  showFreeSlots = false;
  /** Telefonda ve tablette gezilen hafta: 0 bu hafta, 1 gelecek hafta */
  weekOffset = 0;
  /** Telefonda hafta görünümünde açık olan gün */
  weekDay?: WeekDay;

  // Tümü
  query = '';
  allFiltered: Appointment[] = [];
  private searchIndex = new Map<string, string>();
  allActions = new Map<string, RowAction[]>();
  phoneLimit = 30;

  // Randevu kartı penceresi (dar ekranlarda ve hafta/tümü görünümlerinde)
  cardDialogVisible = false;
  viewingAppointment: Appointment | null = null;

  // Durum güncelleme penceresi
  statusDialogVisible = false;
  selectedAppointment: Appointment | null = null;
  newStatus: ClosingStatus = AppointmentStatus.Completed;
  appointmentNote = '';
  statusSaving = false;

  // Planlandı durumuna geri dönüş sunucuda desteklenmediği için seçim listesinde yok
  readonly statusChoices: ClosingStatus[] = [AppointmentStatus.Completed, AppointmentStatus.NoShow, AppointmentStatus.Cancelled];

  // Saat değiştirme penceresi (randevuyu boş bir saate taşıma)
  rescheduleDialogVisible = false;
  reschedulingAppointment: Appointment | null = null;
  rescheduleDate: Date | null = null;
  rescheduleSlots: RescheduleSlot[] = [];
  rescheduleTime: string | null = null;
  rescheduleSaving = false;
  rescheduleError = '';
  today: Date = new Date();

  // Hastaya WhatsApp'tan bildirme: randevu kartındaki iki mesaj ve saat değişince açılan pencere
  readonly messageType = AppointmentMessageType;
  readonly reminderDay = reminderDay;
  readonly callLink = callLink;
  readonly whatsAppChat = whatsAppChat;
  messageDialogVisible = false;
  movedAppointment: Appointment | null = null;

  constructor(private appointmentService: AppointmentService, private messageService: MessageService) {
    onReturn(() => this.getAppointments(true));
  }

  ngOnInit() {
    if (this.isTouch()) this.weekOffset = this.homeWeek;
    this.getAppointments();
    this.clock = setInterval(() => {
      const previous = this.now;
      this.now = new Date();
      // Gece yarısını geçince "bugün" ve "bu hafta" yeniden hesaplanır
      if (!isSameDay(previous, this.now)) this.processAppointments();
      else this.nowIndex = this.findNowIndex();
    }, 60000);
  }

  ngOnDestroy() {
    if (this.clock) clearInterval(this.clock);
  }

  /** quiet: liste yerinde dururken arkada yenilenir, yenilenemezse eskisi kalır */
  getAppointments(quiet = false) {
    quiet &&= !this.loadError && !this.loading;
    this.loading = !quiet;
    this.loadError = false;
    this.appointmentService.getAll().subscribe({
      next: appointments => {
        this.appointments = appointments;
        this.processAppointments();
        this.loading = false;
      },
      error: () => { this.loadError = !quiet; this.loading = false; }
    });
  }

  setView(view: View) {
    this.view = view;
    sessionStorage.setItem(VIEW_KEY, view);
    // "Hafta"ya yeniden dokunmak gezilen haftadan bugüne döndürür
    if (view === 'week') this.goToWeek(this.isTouch() ? this.homeWeek : 0);
  }

  processAppointments() {
    const now = this.now = new Date();
    const byTime = (a: Appointment, b: Appointment) => a.date.localeCompare(b.date);

    this.todayAppointments = this.appointments.filter(app => isSameDay(new Date(app.date), now)).sort(byTime);
    // Seçili randevu korunur; yoksa şu an süren ya da sıradaki planlı randevu seçilir
    const keep = this.selected && this.todayAppointments.find(a => a.id === this.selected!.id);
    this.selected = keep || this.defaultSelection();
    this.nowIndex = this.findNowIndex();

    this.buildWeek();
    this.buildAll();
  }

  private defaultSelection(): Appointment | null {
    const nowMs = this.now.getTime();
    return this.todayAppointments.find(a => (a.status ?? AppointmentStatus.Planned) === AppointmentStatus.Planned && appointmentRange(a).end > nowMs)
      ?? this.todayAppointments[0] ?? null;
  }

  private findNowIndex(): number {
    const nowMs = this.now.getTime();
    const index = this.todayAppointments.findIndex(a => appointmentRange(a).start > nowMs);
    return index === -1 ? this.todayAppointments.length : index;
  }

  // ---------- Bugün ----------

  get todayTitle(): string {
    return 'Bugün, ' + this.now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  }

  get headerTitle(): string {
    if (this.view === 'today') return this.todayTitle;
    if (this.view === 'all') return 'Tüm randevular';
    // Telefonda haftalar arasında gezilebilir
    return this.isPhone() ? this.weekRange : this.weekName;
  }

  get headerSubtitle(): string | null {
    if (this.loading || this.loadError) return null;
    if (this.view === 'today') {
      return `${this.now.toLocaleDateString('tr-TR', { weekday: 'long' })}, ${this.countLabel(this.todayAppointments.length)}`;
    }
    if (this.view === 'week') {
      if (this.isPhone()) return `${this.weekName}, ${this.countLabel(this.weeklyAppointments.length)}`;
      return `${this.weekRange}, ${this.countLabel(this.weeklyAppointments.length)}`;
    }
    return this.appointments.length ? this.countLabel(this.appointments.length) : null;
  }

  /** "21–25 Aralık" ya da "28 Aralık – 1 Ocak" */
  private get weekRange(): string {
    const friday = new Date(this.weekStart);
    friday.setDate(friday.getDate() + 4);
    const label = (d: Date) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
    return friday.getMonth() === this.weekStart.getMonth() ? `${this.weekStart.getDate()}–${label(friday)}` : `${label(this.weekStart)} – ${label(friday)}`;
  }

  private get weekName(): string {
    switch (this.weekOffset) {
      case 0: return 'Bu hafta';
      case 1: return 'Gelecek hafta';
      case -1: return 'Geçen hafta';
      default: return `${Math.abs(this.weekOffset)} hafta ${this.weekOffset > 0 ? 'sonra' : 'önce'}`;
    }
  }

  countLabel(n: number): string {
    return n === 0 ? 'randevu yok' : `${n} randevu`;
  }

  /** Bugünkü listede satıra basınca: geniş ekranda yandaki kart değişir, darda kart pencere olarak açılır */
  onRowSelect(app: Appointment) {
    if (this.isWide()) this.selected = app;
    else this.openCard(app);
  }

  isPast(app: Appointment): boolean {
    return appointmentRange(app).end <= this.now.getTime();
  }

  // ---------- Bu hafta ----------

  private buildWeek() {
    const now = this.now;
    this.weekStart = startOfWeek(now);
    this.weekStart.setDate(this.weekStart.getDate() + 7 * this.weekOffset);
    this.weekEnd = endOfWeek(this.weekStart);
    this.weeklyAppointments = this.appointments
      .filter(app => { const d = new Date(app.date); return d >= this.weekStart && d <= this.weekEnd; })
      .sort((a, b) => a.date.localeCompare(b.date));

    this.weekDays = [];
    for (let i = 0; i < 5; i++) { // pazartesi – cuma; hafta sonu randevu verilmiyor
      const date = new Date(this.weekStart);
      date.setDate(this.weekStart.getDate() + i);
      const dayApps = this.weeklyAppointments.filter(a => isSameDay(new Date(a.date), date));

      // Boş saat: geçmemiş ve iptal edilmemiş hiçbir randevunun kaplamadığı yarım saat
      const open = WORKDAY_SLOTS.filter(time => !dayApps.some(a => blocksTime(a) && coversMoment(a, atTime(date, time))));
      const free = open.filter(time => atTime(date, time) > now);

      const entries: WeekEntry[] = dayApps.map(app => ({ kind: 'appt', time: toTimeLabel(new Date(app.date)), app }));
      if (this.showFreeSlots) {
        free.forEach(time => entries.push({ kind: 'free', time }));
        entries.sort((a, b) => a.time.localeCompare(b.time) || (a.kind === 'appt' ? -1 : 1));
      }

      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      this.weekDays.push({
        date, isToday: isSameDay(date, now), isPast: endOfDay < now, count: dayApps.length, entries, free, load: 1 - open.length / WORKDAY_SLOTS.length
      });
    }

    // Açık gün korunur; yoksa bugün, hafta sonuysa haftanın ilk günü
    this.weekDay = this.weekDays.find(d => this.weekDay && isSameDay(d.date, this.weekDay.date)) ?? this.weekDays.find(d => d.isToday) ?? this.weekDays[0];
  }

  toggleFreeSlots(show: boolean) {
    this.showFreeSlots = show;
    this.buildWeek();
  }

  // Telefonda gün gün gezme

  /** Hafta sonunda önümüzdeki hafta açılır */
  private get homeWeek(): number {
    return [0, 6].includes(this.now.getDay()) ? 1 : 0;
  }

  private goToWeek(offset: number, day?: number) {
    this.weekOffset = offset;
    this.weekDay = undefined;
    this.buildWeek();
    if (day !== undefined) this.weekDay = this.weekDays[day];
  }

  /** Haftalar arasında gezerken aynı gün açık kalır */
  moveWeek(step: number) {
    this.goToWeek(this.weekOffset + step, this.weekDays.indexOf(this.weekDay!));
  }

  moveDay(step: number) {
    const day = this.weekDays.indexOf(this.weekDay!) + step;
    if (this.weekDays[day]) this.weekDay = this.weekDays[day];
    else this.goToWeek(this.weekOffset + step, step > 0 ? 0 : 4);
  }

  dateParam(date: Date): string {
    return toLocalDate(date);
  }

  /** Bir gün açıkken "Yeni randevu" o günle açılır */
  get newDay(): { date?: string } {
    const day = this.view === 'week' && this.isPhone() ? this.weekDay : undefined;
    return day && !day.isPast ? { date: toLocalDate(day.date) } : {};
  }

  // ---------- Tümü ----------

  private buildAll() {
    this.searchIndex = new Map(this.appointments.map(a => [a.id, searchKey(`${a.patientName} ${a.notes ?? ''} ${a.completionNotes ?? ''}`)]));
    this.allActions = new Map(this.appointments.map(a => [a.id, this.buildActions(a)]));
    this.applyFilter();
  }

  onSearch() {
    this.phoneLimit = 30;
    this.applyFilter();
  }

  private applyFilter() {
    const words = searchKey(this.query).split(/\s+/).filter(Boolean);
    const list = words.length
      ? this.appointments.filter(a => words.every(w => this.searchIndex.get(a.id)!.includes(w)))
      : this.appointments;
    // En yeni tarih üstte
    this.allFiltered = [...list].sort((a, b) => b.date.localeCompare(a.date));
  }

  private buildActions(app: Appointment): RowAction[] {
    return [
      { label: 'Randevu kartı', icon: 'pi pi-id-card', command: () => this.openCard(app) },
      { label: 'Durumu güncelle', icon: 'pi pi-sync', command: () => this.openStatusDialog(app) },
      { label: 'Saati değiştir', icon: 'pi pi-clock', command: () => this.openRescheduleDialog(app), disabled: !this.canReschedule(app) }
    ];
  }

  // ---------- Randevu kartı ----------

  openCard(app: Appointment) {
    this.viewingAppointment = app;
    this.cardDialogVisible = true;
  }

  initials(name: string): string {
    return initialsOf(name);
  }

  timeRange(app: Appointment): string {
    const { start, end } = appointmentRange(app);
    return `${toTimeLabel(new Date(start))}–${toTimeLabel(new Date(end))}`;
  }

  durationOf(app: Appointment): number {
    return app.duration || 30;
  }

  statusLabel(status: AppointmentStatus | undefined): string {
    return APPOINTMENT_STATUS_LABELS[status ?? AppointmentStatus.Planned];
  }

  /** Durum notunun adı: tamamlanınca yapılan işlem, gelmeyince ve iptalde sebep */
  noteLabel(status: AppointmentStatus | undefined): string {
    switch (status) {
      case AppointmentStatus.Completed: return 'Yapılan işlem';
      case AppointmentStatus.NoShow: return 'Gelmeme sebebi';
      case AppointmentStatus.Cancelled: return 'İptal sebebi';
      default: return 'Not';
    }
  }

  notePlaceholder(status: AppointmentStatus): string {
    switch (status) {
      case AppointmentStatus.Completed: return 'Örn: Üst tel değiştirildi, lastik verildi';
      case AppointmentStatus.NoShow: return 'Örn: Telefonla ulaşılamadı';
      default: return 'Örn: Hasta erteleme istedi';
    }
  }

  /** Sadece planlanan randevuların saati değiştirilebilir (tamamlanan, iptal ve gelmedi geçmiş kayıttır) */
  canReschedule(app: Appointment): boolean {
    return (app.status ?? AppointmentStatus.Planned) === AppointmentStatus.Planned;
  }

  // ---------- Hastaya mesaj ----------

  /** Mesaj yalnızca henüz başlamamış planlı randevu için gönderilir */
  canMessage(app: Appointment): boolean {
    return this.canReschedule(app) && appointmentRange(app).start > this.now.getTime();
  }

  /** Randevuya bir gün kala tek mesaj gider: hatırlatma gidecekse (ya da gittiyse) ilk mesaj artık önerilmez */
  firstMessageCovered(app: Appointment): boolean {
    return !app.firstMessageOpenedAt && reminderDay(app) <= this.now && dayBeforeMessage(app) === AppointmentMessageType.Reminder;
  }

  /** Hatırlatma satırı: günü gelmediyse 'later', ilk mesaj yetiyorsa 'covered', aksi halde düğme */
  reminderState(app: Appointment): 'later' | 'covered' | 'due' {
    if (app.reminderOpenedAt) return 'due';
    if (reminderDay(app) > this.now) return 'later';
    return dayBeforeMessage(app) === AppointmentMessageType.First ? 'covered' : 'due';
  }

  // ---------- Durum güncelleme ----------

  openStatusDialog(appointment: Appointment) {
    this.cardDialogVisible = false;
    this.selectedAppointment = appointment;
    const current = appointment.status ?? AppointmentStatus.Planned;
    this.newStatus = current === AppointmentStatus.Planned ? AppointmentStatus.Completed : current as ClosingStatus;
    this.appointmentNote = '';
    this.statusDialogVisible = true;
  }

  saveStatus() {
    const appointment = this.selectedAppointment;
    if (!appointment || !this.newStatus || this.statusSaving) return;

    const status = this.newStatus;
    this.statusSaving = true;
    this.appointmentService.changeStatus(status, { id: appointment.id, completionNotes: this.appointmentNote }).subscribe({
      next: () => {
        appointment.status = status;
        // Not sayfa yenilenmeden görünsün
        if (this.appointmentNote) appointment.completionNotes = this.appointmentNote;
        this.processAppointments();
        this.statusSaving = false;
        this.statusDialogVisible = false;
        this.messageService.add({ severity: 'success', summary: 'Durum güncellendi', detail: `${appointment.patientName}: ${this.statusLabel(status)}` });
      },
      error: err => {
        this.statusSaving = false;
        this.messageService.add({ severity: 'error', summary: 'Durum güncellenemedi', detail: getErrorMessage(err, 'Bir sorun oluştu, biraz sonra tekrar deneyin.') });
      }
    });
  }

  // ---------- Saat değiştirme ----------

  openRescheduleDialog(app: Appointment) {
    if (!this.canReschedule(app)) return;
    this.cardDialogVisible = false;
    this.reschedulingAppointment = app;
    this.rescheduleTime = null;
    this.rescheduleError = '';
    this.today = new Date();

    // Takvim randevunun kendi gününde açılır (o gün geçmişte kaldıysa bugünde)
    const appDay = new Date(app.date);
    appDay.setHours(0, 0, 0, 0);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    this.rescheduleDate = appDay < todayStart ? todayStart : appDay;

    this.generateRescheduleSlots();
    this.rescheduleDialogVisible = true;
  }

  onRescheduleDateSelect(date: Date) {
    this.rescheduleDate = date;
    this.rescheduleTime = null;
    this.rescheduleError = '';
    this.generateRescheduleSlots();
  }

  /** Seçilen günün saatlerini, randevunun süresi boyunca boş olup olmamasına göre işaretler */
  generateRescheduleSlots() {
    this.rescheduleSlots = [];
    const app = this.reschedulingAppointment;
    if (!app || !this.rescheduleDate) return;

    const day = this.rescheduleDate;
    const now = new Date();
    const durationMs = appointmentRange(app).end - appointmentRange(app).start;
    const currentStart = new Date(app.date).getTime();
    const dayEnd = atTime(day, DAY_END).getTime();

    // Çakışma kontrolünde iptal edilenler ve randevunun kendisi sayılmaz
    const others = this.appointments
      .filter(a => a.id !== app.id && blocksTime(a))
      .map(a => appointmentRange(a));

    this.rescheduleSlots = WORKDAY_SLOTS.map(time => {
      const start = atTime(day, time);
      const startMs = start.getTime();
      const endMs = startMs + durationMs;

      let state: RescheduleSlot['state'];
      if (startMs === currentStart) state = 'current';
      else if (start <= now) state = 'past';
      else if (endMs > dayEnd || others.some(o => o.start < endMs && o.end > startMs)) state = 'booked';
      else state = 'free';
      return { time, state };
    });
  }

  slotLabel(slot: RescheduleSlot): string {
    const state = { free: 'boş', booked: 'dolu', past: 'geçmiş saat', current: 'randevunun şu anki saati' }[slot.state];
    return `${slot.time}, ${state}`;
  }

  selectRescheduleTime(slot: RescheduleSlot) {
    if (slot.state !== 'free') return;
    this.rescheduleTime = slot.time;
    this.rescheduleError = '';
  }

  saveReschedule() {
    const app = this.reschedulingAppointment;
    if (!app || !this.rescheduleDate || !this.rescheduleTime || this.rescheduleSaving) return;

    const newDate = toLocalIso(atTime(this.rescheduleDate, this.rescheduleTime));
    const newTime = this.rescheduleTime;

    this.rescheduleSaving = true;
    this.appointmentService.reschedule(app.id, newDate).subscribe({
      next: () => {
        // Randevu yeni saatine taşınır; eski saati listelerde artık boş görünür
        app.date = newDate;
        this.processAppointments();
        this.rescheduleSaving = false;
        this.rescheduleDialogVisible = false;
        // Sunucu eski saatin mesaj işaretlerini sıfırladı: taze haliyle yeni saat hastaya bildirilir
        this.appointmentService.getAll().subscribe({
          next: appointments => {
            this.appointments = appointments;
            this.processAppointments();
            this.movedAppointment = appointments.find(a => a.id === app.id) ?? null;
            this.messageDialogVisible = !!this.movedAppointment;
          },
          error: () => {
            const label = new Date(newDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
            this.messageService.add({ severity: 'success', summary: 'Randevu taşındı', detail: `${app.patientName}: ${label}, ${newTime}` });
          }
        });
      },
      error: err => {
        this.rescheduleError = getErrorMessage(err, 'Randevu saati değiştirilemedi.');
        this.rescheduleSaving = false;
        // Başka bir ekrandan alınmış olabilecek saatleri görmek için listeyi tazele
        this.appointmentService.getAll().subscribe({
          next: appointments => {
            this.appointments = appointments;
            this.processAppointments();
            // Yanıt gelene kadar pencere başka bir randevu için açılmış olabilir
            if (this.reschedulingAppointment !== app) return;
            const fresh = this.appointments.find(a => a.id === app.id);
            if (fresh) this.reschedulingAppointment = fresh;
            this.rescheduleTime = null;
            this.generateRescheduleSlots();
          }
        });
      }
    });
  }
}
