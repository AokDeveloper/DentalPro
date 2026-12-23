import { Component, ViewChild, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { FullCalendarComponent, FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, DateSelectArg, EventClickArg, EventDropArg, EventInput, EventSourceFuncArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin, { DateClickArg, EventResizeDoneArg } from '@fullcalendar/interaction';
import trLocale from '@fullcalendar/core/locales/tr';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { CalendarModule } from 'primeng/calendar';
import { InputSwitchModule } from 'primeng/inputswitch';
import { CheckboxModule } from 'primeng/checkbox';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Observable, Subscription } from 'rxjs';

import { AppointmentService } from '../appointments/services/appointment.service';
import { APPOINTMENT_STATUS_LABELS, Appointment, AppointmentStatus } from '../../core/models/appointment';
import { getErrorMessage } from '../../core/utils/http-error';
import { dangerConfirmation } from '../../shared/confirm';
import { toLocalIso } from '../../core/utils/date-time';
import { appointmentRange } from '../../core/utils/appointment-slots';
import { PlannerEvent, PlannerEventPayload, PlannerEventType, PlannerService } from './services/planner.service';
import { mediaQuery, PHONE_QUERY, TOUCH_QUERY } from '../../core/utils/media';
import { onReturn } from '../../core/utils/resume';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';
import { LoadErrorComponent } from '../../shared/load-error/load-error.component';
import { OpenTasksComponent } from './open-tasks/open-tasks.component';
import { PhoneDateComponent } from '../../shared/phone-date/phone-date.component';
import { SHEET_DIALOG } from '../../shared/sheet/phone-sheet.directive';
import { SwipeDirective } from '../../shared/swipe.directive';

interface EventForm {
  title: string;
  type: PlannerEventType;
  allDay: boolean;
  start: Date;
  end: Date;          // Tüm gün kayıtlarında son gün (dahil); kaydederken ertesi güne çevrilir
  description: string;
  isCompleted: boolean;
}

/** Kayıt türleri: renkler planner.styles.scss içinde (.ol-ev-note vb.), açık ve koyu temaya göre */
const TYPE_META: Record<number, { label: string, plural: string, cls: string, icon: string }> = {
  [PlannerEventType.Not]: { label: 'Not', plural: 'Notlar', cls: 'note', icon: 'pi pi-pencil' },
  [PlannerEventType.Toplanti]: { label: 'Toplantı', plural: 'Toplantılar', cls: 'meeting', icon: 'pi pi-users' },
  [PlannerEventType.Gorev]: { label: 'Görev', plural: 'Görevler', cls: 'task', icon: 'pi pi-check-square' },
  [PlannerEventType.Hatirlatma]: { label: 'Hatırlatma', plural: 'Hatırlatmalar', cls: 'reminder', icon: 'pi pi-bell' }
};

// Randevular durum rengiyle çizilir, Randevular ekranıyla aynı anlamda
const APPOINTMENT_CLASS: Record<AppointmentStatus, string> = {
  [AppointmentStatus.Planned]: 'planned',
  [AppointmentStatus.Completed]: 'completed',
  [AppointmentStatus.Cancelled]: 'cancelled',
  [AppointmentStatus.NoShow]: 'noshow'
};

const TYPES = [PlannerEventType.Not, PlannerEventType.Toplanti, PlannerEventType.Gorev, PlannerEventType.Hatirlatma];

type ViewName = 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay' | 'listWeek';
const VIEW_LABELS: Record<ViewName, string> = { dayGridMonth: 'Ay', timeGridWeek: 'Hafta', timeGridDay: 'Gün', listWeek: 'Ajanda' };
/** Telefonda haftalık görünüm yedi dar sütuna düştüğü için sunulmaz */
const PHONE_VIEWS: ViewName[] = ['timeGridDay', 'listWeek', 'dayGridMonth'];
const DESKTOP_VIEWS: ViewName[] = ['dayGridMonth', 'timeGridWeek', 'timeGridDay', 'listWeek'];

@Component({
  selector: 'app-planner',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule, FullCalendarModule,
    ButtonModule, SHEET_DIALOG, InputTextModule, InputTextareaModule, CalendarModule, InputSwitchModule, CheckboxModule,
    PageHeaderComponent, LoadErrorComponent, StatusBadgeComponent, OpenTasksComponent, PhoneDateComponent, SwipeDirective
  ],
  // Stiller (FullCalendar tema uyumu ve ekranın kendisi) global: app/features/planner/planner.styles.scss
  templateUrl: './planner.component.html'
})
export class PlannerComponent {

  @ViewChild('calendar') calendarComponent!: FullCalendarComponent;
  @ViewChild(OpenTasksComponent) openTasks?: OpenTasksComponent;

  readonly isPhone = mediaQuery(PHONE_QUERY);
  readonly isTouch = mediaQuery(TOUCH_QUERY);

  // Üstteki filtre düğmeleri: hangi kayıtlar takvimde görünsün
  filterItems = [
    { key: 'appointments', label: 'Randevular', cls: 'planned' },
    ...TYPES.map(t => ({ key: String(t), label: TYPE_META[t].plural, cls: TYPE_META[t].cls }))
  ];
  activeFilters = new Set<string>(this.filterItems.map(f => f.key));

  typeOptions = TYPES.map(t => ({ label: TYPE_META[t].label, value: t, icon: TYPE_META[t].icon, cls: TYPE_META[t].cls }));

  // Takvimin üst satırı: başlık, önceki/sonraki ve görünüm seçimi
  title = '';
  currentView: ViewName = this.initialView();
  todayInView = true;

  // Randevular bir kez yüklenir; filtre değişince tekrar istenmez
  private appointmentsCache: Appointment[] | null = null;
  calendarLoading = true;
  /** Yüklenemeyen kaynaklar; takvim eksik kalınca nedeni üstünde yazar */
  readonly failedSources = new Set<'appointments' | 'planner'>();
  private appointmentsRequest?: Subscription;
  private eventsRequest?: Subscription;

  // Kayıt ekleme/düzenleme penceresi
  eventDialogVisible = false;
  editingEvent: PlannerEvent | null = null;
  form: EventForm = this.emptyForm();
  saving = false;
  dialogError = '';

  // Randevu detayı penceresi
  appointmentDialogVisible = false;
  viewingAppointment: Appointment | null = null;

  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin],
    locale: trLocale,
    initialView: this.currentView,
    headerToolbar: false,
    firstDay: 1,
    height: 'auto',
    nowIndicator: true,
    slotMinTime: '07:00:00',
    slotMaxTime: '21:00:00',
    scrollTime: '08:00:00',
    slotDuration: '00:30:00',
    allDayText: 'Tüm gün',
    noEventsText: 'Bu aralıkta kayıt yok',
    slotLabelFormat: { hour: '2-digit', minute: '2-digit', hour12: false },
    eventTimeFormat: { hour: '2-digit', minute: '2-digit', hour12: false },
    businessHours: { daysOfWeek: [1, 2, 3, 4, 5], startTime: '08:30', endTime: '17:00' },
    dayMaxEvents: this.isPhone() ? 5 : 3,
    selectable: true,
    longPressDelay: 500, // parmakla taşımak ve seçmek için basılı tutma süresi
    selectMirror: true,
    editable: true,
    eventSources: [
      { id: 'appointments', events: (info, success, failure) => this.loadAppointmentEvents(info, success, failure) },
      { id: 'planner', events: (info, success, failure) => this.loadPlannerEvents(info, success, failure) }
    ],
    loading: loading => queueMicrotask(() => this.calendarLoading = loading),
    select: arg => this.onSelect(arg),
    dateClick: arg => this.onDateTap(arg),
    moreLinkContent: arg => this.isPhoneMonth ? '+' + arg.num : arg.text,
    moreLinkClick: arg => this.isPhoneMonth ? this.openDay(arg.date) : 'popover',
    eventClick: arg => this.onEventClick(arg),
    eventDrop: arg => this.onEventMoved(arg),
    eventResize: arg => this.onEventMoved(arg),
    datesSet: arg => {
      localStorage.setItem('plannerView', arg.view.type);
      const now = Date.now();
      // Takvim kendi çizim döngüsünde çağırır; başlık bir sonraki turda güncellenir
      queueMicrotask(() => {
        this.title = arg.view.title;
        this.currentView = arg.view.type as ViewName;
        this.todayInView = now >= arg.view.currentStart.getTime() && now < arg.view.currentEnd.getTime();
      });
    },
    eventDidMount: info => {
      const p: PlannerEvent | undefined = info.event.extendedProps['planner'];
      const a: Appointment | undefined = info.event.extendedProps['appointment'];
      const tip = p ? [TYPE_META[p.type]?.label, p.description].filter(Boolean).join(': ')
                    : a ? [`Randevu, ${APPOINTMENT_STATUS_LABELS[a.status ?? AppointmentStatus.Planned]}`, a.isImportant ? 'önemli' : '', a.notes].filter(Boolean).join(', ') : '';
      if (tip) info.el.setAttribute('title', tip);
    }
  };

  constructor(
    private plannerService: PlannerService,
    private appointmentService: AppointmentService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService
  ) {
    // Yeni randevular gelene kadar takvim olduğu gibi durur; yenilenemezse eskisi kalır
    onReturn(() => this.appointmentService.getAll().subscribe({
      next: appointments => { this.appointmentsCache = appointments; this.refetchAll(); },
      error: () => { /* bağlantı yok */ }
    }));
    // Tablet ekranı bölününce telefon düzenine geçilir; orada hafta görünümü olmadığı için gün açılır
    effect(() => {
      if (this.isPhone() && this.currentView === 'timeGridWeek') this.changeView('timeGridDay');
    });
  }

  // ---------- Üst satır: tarih aralığı ve görünüm ----------

  private initialView(): ViewName {
    const saved = localStorage.getItem('plannerView') as ViewName | null;
    if (this.isPhone()) return saved && PHONE_VIEWS.includes(saved) ? saved : saved === 'timeGridWeek' ? 'timeGridDay' : 'listWeek';
    return saved && DESKTOP_VIEWS.includes(saved) ? saved : 'timeGridWeek';
  }

  /** Görünüm düğmeleri; dizi ekran sınıfı değişmedikçe aynı kalır (düğmeler her çizimde yeniden oluşmasın) */
  readonly views = computed(() => (this.isPhone() ? PHONE_VIEWS : DESKTOP_VIEWS).map(name => ({ name, label: VIEW_LABELS[name] })));

  /** Telefonda ay görünümü: kayıtlar ince renkli çizgidir, güne dokununca o gün açılır */
  private get isPhoneMonth(): boolean {
    return this.isPhone() && this.currentView === 'dayGridMonth';
  }

  private openDay(date: Date) {
    // Takvim dokunmayı işlerken görünüm değişmesin
    queueMicrotask(() => this.calendarComponent.getApi().changeView('timeGridDay', date));
  }

  /** Dokunmatikte takvimi yana kaydırmak önceki ya da sonraki güne, haftaya, aya geçer */
  onSwipe(step: number) {
    if (!this.isTouch()) return;
    if (step > 0) this.next(); else this.prev();
  }

  prev() { this.calendarComponent.getApi().prev(); }
  next() { this.calendarComponent.getApi().next(); }
  goToday() { this.calendarComponent.getApi().today(); }
  changeView(view: ViewName) { this.calendarComponent.getApi().changeView(view); }

  // ---------- Takvim veri kaynakları ----------

  private loadAppointmentEvents(_info: EventSourceFuncArg, success: (e: EventInput[]) => void, failure: (e: Error) => void) {
    // Takvim yalnızca son isteğin yanıtını kullanır; tarih ya da filtre değişince öncekinin yeniden denenmesine gerek kalmaz
    this.appointmentsRequest?.unsubscribe();
    this.failedSources.delete('appointments');
    if (!this.activeFilters.has('appointments')) { success([]); return; }
    const emit = () => success((this.appointmentsCache || []).map(a => this.appointmentToEvent(a)));
    if (this.appointmentsCache) { emit(); return; }

    this.appointmentsRequest = this.appointmentService.getAll().subscribe({
      next: appointments => { this.appointmentsCache = appointments; emit(); },
      error: err => { this.failedSources.add('appointments'); failure(err); }
    });
  }

  private loadPlannerEvents(info: EventSourceFuncArg, success: (e: EventInput[]) => void, failure: (e: Error) => void) {
    this.eventsRequest?.unsubscribe();
    this.failedSources.delete('planner');
    this.eventsRequest = this.plannerService.getEvents(toLocalIso(info.start), toLocalIso(info.end)).subscribe({
      next: events => success(events.filter(e => this.activeFilters.has(String(e.type))).map(e => this.plannerToEvent(e))),
      error: err => { this.failedSources.add('planner'); failure(err); }
    });
  }

  private appointmentToEvent(a: Appointment): EventInput {
    const status: AppointmentStatus = a.status ?? AppointmentStatus.Planned;
    return {
      id: 'appt-' + a.id,
      title: a.patientName || 'Randevu',
      start: a.date,
      end: toLocalIso(new Date(appointmentRange(a).end)),
      editable: false,                  // Randevu saati Randevular ekranındaki "Saati değiştir" ile değişir
      classNames: ['ol-ev', 'ol-ev-' + APPOINTMENT_CLASS[status], ...(a.isImportant ? ['ol-ev-important'] : []),
        ...(status === AppointmentStatus.Cancelled ? ['ol-ev-struck'] : [])],
      extendedProps: { appointment: a }
    };
  }

  private plannerToEvent(e: PlannerEvent): EventInput {
    const meta = TYPE_META[e.type] || TYPE_META[PlannerEventType.Not];
    return {
      id: e.id,
      title: e.title,
      start: e.start,
      end: e.end,
      allDay: e.allDay,
      classNames: ['ol-ev', 'ol-ev-' + meta.cls, ...(e.isCompleted ? ['ol-ev-struck', 'ol-ev-done'] : [])],
      extendedProps: { planner: e }
    };
  }

  private refetchPlanner() {
    this.calendarComponent?.getApi().getEventSourceById('planner')?.refetch();
  }

  // ---------- Filtreler ----------

  toggleFilter(key: string) {
    if (this.activeFilters.has(key)) this.activeFilters.delete(key);
    else this.activeFilters.add(key);
    this.refetchAll();
  }

  get failedText(): string {
    if (this.failedSources.size > 1) return 'Takvim yüklenemedi';
    return this.failedSources.has('appointments') ? 'Randevular yüklenemedi' : 'Planlayıcı kayıtları yüklenemedi';
  }

  refetchAll() {
    this.calendarComponent?.getApi().refetchEvents();
  }

  // ---------- Takvim etkileşimleri ----------

  private onSelect(arg: DateSelectArg) {
    this.calendarComponent.getApi().unselect();
    if (arg.allDay) {
      const lastDay = new Date(arg.end);
      lastDay.setDate(lastDay.getDate() - 1);
      this.openCreate({ start: arg.start, end: lastDay, allDay: true });
    } else {
      this.openCreate({ start: arg.start, end: arg.end, allDay: false });
    }
  }

  /** Telefonda ay görünümünde dokunulan gün açılır; tablette boş yere dokunmak, farede tıklamak gibi yeni kayıt açar */
  private onDateTap(arg: DateClickArg) {
    if (this.isPhoneMonth) this.openDay(arg.date);
    else if (this.isTouch() && !this.isPhone()) {
      this.openCreate({ start: arg.date, end: arg.allDay ? arg.date : new Date(arg.date.getTime() + 30 * 60000), allDay: arg.allDay });
    }
  }

  private onEventClick(arg: EventClickArg) {
    arg.jsEvent.preventDefault();
    if (this.isPhoneMonth) return;
    const p: PlannerEvent | undefined = arg.event.extendedProps['planner'];
    const a: Appointment | undefined = arg.event.extendedProps['appointment'];
    if (p) this.openEdit(p);
    else if (a) { this.viewingAppointment = a; this.appointmentDialogVisible = true; }
  }

  // Sürükle-bırak veya süre uzatma: sadece kendi kayıtlarımız taşınabilir
  private onEventMoved(arg: EventDropArg | EventResizeDoneArg) {
    const ev = arg.event;
    const p: PlannerEvent | undefined = ev.extendedProps['planner'];
    if (!p || !ev.start) { arg.revert(); return; }

    let end = ev.end;
    if (!end) {
      // Tüm gün <-> saatli arasında taşınınca bitiş boş gelir: varsayılan süre verilir
      end = new Date(ev.start);
      if (ev.allDay) end.setDate(end.getDate() + 1); else end.setHours(end.getHours() + 1);
    }

    const payload: PlannerEventPayload = {
      title: p.title, description: p.description, type: p.type, isCompleted: p.isCompleted,
      start: toLocalIso(ev.start), end: toLocalIso(end), allDay: ev.allDay
    };
    this.plannerService.update(p.id, payload).subscribe({
      next: () => {
        ev.setExtendedProp('planner', { ...p, ...payload });
        if (p.type === PlannerEventType.Gorev) this.openTasks?.reload();
      },
      error: err => {
        arg.revert();
        this.messageService.add({ severity: 'error', summary: 'Kayıt taşınamadı', detail: getErrorMessage(err, 'Bir sorun oluştu, biraz sonra tekrar deneyin.') });
      }
    });
  }

  // ---------- Ekleme / düzenleme penceresi ----------

  private emptyForm(): EventForm {
    const start = new Date();
    start.setMinutes(0, 0, 0);
    start.setHours(start.getHours() + 1);
    const end = new Date(start.getTime() + 60 * 60000);
    return { title: '', type: PlannerEventType.Not, allDay: false, start, end, description: '', isCompleted: false };
  }

  openCreate(opts?: { start?: Date, end?: Date, allDay?: boolean, type?: PlannerEventType }) {
    this.editingEvent = null;
    this.dialogError = '';
    const f = this.emptyForm();
    if (opts?.start) f.start = new Date(opts.start);
    if (opts?.end) f.end = new Date(opts.end);
    if (opts?.allDay !== undefined) f.allDay = opts.allDay;
    if (opts?.type) f.type = opts.type;
    if (f.allDay) { f.start.setHours(0, 0, 0, 0); f.end.setHours(0, 0, 0, 0); }
    this.form = f;
    this.eventDialogVisible = true;
  }

  openNewTask() {
    const today = new Date();
    this.openCreate({ start: today, end: today, allDay: true, type: PlannerEventType.Gorev });
  }

  openEdit(e: PlannerEvent) {
    this.editingEvent = e;
    this.dialogError = '';
    const start = new Date(e.start);
    const end = new Date(e.end);
    if (e.allDay) end.setDate(end.getDate() - 1); // pencerede son gün (dahil) gösterilir
    this.form = {
      title: e.title, type: e.type, allDay: e.allDay, start, end,
      description: e.description || '', isCompleted: e.isCompleted
    };
    this.eventDialogVisible = true;
  }

  onAllDayChange() {
    const f = this.form;
    if (f.allDay) {
      f.start = new Date(f.start); f.start.setHours(0, 0, 0, 0);
      f.end = new Date(f.end); f.end.setHours(0, 0, 0, 0);
      if (f.end < f.start) f.end = new Date(f.start);
    } else {
      f.start = new Date(f.start); f.start.setHours(9, 0, 0, 0);
      f.end = new Date(f.start.getTime() + 60 * 60000);
    }
  }

  // Başlangıç ileri alınınca bitiş geride kalmasın: süre korunarak kaydırılır
  onStartChange(newStart: Date) {
    if (!newStart) return;
    const f = this.form;
    if (f.allDay) {
      if (f.end < newStart) f.end = new Date(newStart);
    } else if (f.end <= newStart) {
      f.end = new Date(newStart.getTime() + 60 * 60000);
    }
  }

  typeMeta(t: PlannerEventType) { return TYPE_META[t]; }

  save() {
    const f = this.form;
    if (!f.title?.trim()) { this.dialogError = 'Başlığı yazın.'; return; }
    if (!f.start || !f.end) { this.dialogError = 'Başlangıcı ve bitişi seçin.'; return; }

    let start: Date, end: Date;
    if (f.allDay) {
      start = new Date(f.start); start.setHours(0, 0, 0, 0);
      end = new Date(f.end); end.setHours(0, 0, 0, 0); end.setDate(end.getDate() + 1);
      if (end <= start) { this.dialogError = 'Bitiş günü başlangıç gününden önce olamaz.'; return; }
    } else {
      start = f.start; end = f.end;
      if (end <= start) { this.dialogError = 'Bitiş saati başlangıçtan sonra olmalı.'; return; }
    }

    const payload: PlannerEventPayload = {
      title: f.title.trim(),
      description: f.description?.trim() || null,
      type: f.type,
      start: toLocalIso(start),
      end: toLocalIso(end),
      allDay: f.allDay,
      isCompleted: f.type === PlannerEventType.Gorev ? f.isCompleted : false
    };

    this.saving = true;
    this.dialogError = '';
    const request$: Observable<unknown> = this.editingEvent
      ? this.plannerService.update(this.editingEvent.id, payload)
      : this.plannerService.create(payload);

    request$.subscribe({
      next: () => {
        this.saving = false;
        this.eventDialogVisible = false;
        this.messageService.add({ severity: 'success', summary: 'Kaydedildi', detail: `${TYPE_META[payload.type].label}: ${payload.title}` });
        this.refetchPlanner();
        this.openTasks?.reload();
      },
      error: err => {
        this.saving = false;
        this.dialogError = getErrorMessage(err, 'Kayıt kaydedilemedi.');
      }
    });
  }

  confirmDelete() {
    const e = this.editingEvent;
    if (!e) return;
    this.confirmationService.confirm(dangerConfirmation({
      header: 'Kaydı sil',
      message: `"${e.title}" kaydı silinecek. Bu işlem geri alınamaz.`,
      acceptLabel: 'Sil',
      accept: () => {
        this.plannerService.delete(e.id).subscribe({
          next: () => {
            this.eventDialogVisible = false;
            this.messageService.add({ severity: 'success', summary: 'Kayıt silindi', detail: e.title });
            this.refetchPlanner();
            this.openTasks?.reload();
          },
          error: err => { this.dialogError = getErrorMessage(err, 'Kayıt silinemedi.'); }
        });
      }
    }));
  }

  /** Açık görevler kartında bir görev tamamlandı: takvimde de üstü çizilsin */
  onTaskCompleted() {
    this.refetchPlanner();
  }

  // ---------- Randevu detayı ----------

  appointmentEnd(a: Appointment): Date { return new Date(appointmentRange(a).end); }

  noteLabel(status: AppointmentStatus | undefined): string {
    switch (status) {
      case AppointmentStatus.Completed: return 'Yapılan işlem';
      case AppointmentStatus.NoShow: return 'Gelmeme sebebi';
      case AppointmentStatus.Cancelled: return 'İptal sebebi';
      default: return 'Not';
    }
  }

  /** Randevular ekranı bugün görünümünde açılsın */
  openAppointments() {
    this.appointmentDialogVisible = false;
    sessionStorage.setItem('appointmentsView', 'today');
  }
}
