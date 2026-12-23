import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { NgIf } from '@angular/common';
import { parseLocalDate, toLocalDate, toLocalIso } from '../../core/utils/date-time';

const pad = (n: number) => n.toString().padStart(2, '0');

/**
 * Dokunmatik ekranda tarih alanı (bilgisayarda p-calendar kullanılır): dokununca cihazın kendi tarih seçicisi açılır.
 * Doğum tarihi gibi uzak tarihlerde (typed) gün, ay ve yıl sayı klavyesiyle yazılır, noktalar kendiliğinden gelir.
 */
@Component({
  selector: 'ol-phone-date',
  standalone: true,
  imports: [NgIf],
  template: `
    <input *ngIf="typed; else picker" type="text" inputmode="numeric" autocomplete="off" placeholder="gg.aa.yyyy" maxlength="10" class="p-inputtext p-component"
           [id]="inputId" [value]="text" [class.ng-invalid]="invalid" [class.ng-dirty]="invalid" (input)="onType($any($event.target))" />
    <ng-template #picker>
      <input class="p-inputtext p-component" [type]="time ? 'datetime-local' : 'date'" [id]="inputId" [value]="toText(value)" [min]="toText(min)" [max]="toText(max)"
             (change)="onPick($any($event.target))" />
    </ng-template>
  `
})
export class PhoneDateComponent implements OnChanges {
  @Input() inputId = '';
  @Input() value: Date | null = null;
  @Output() valueChange = new EventEmitter<Date | null>();
  /** Saat de seçilir */
  @Input() time = false;
  /** Seçici yerine sayı klavyesi; tarih tamamlanana kadar değer null */
  @Input() typed = false;
  @Input() min: Date | null = null;
  @Input() max: Date | null = null;
  @Input() invalid = false;

  /** Yazılan metin, ör. "05.03.2" */
  text = '';

  ngOnChanges() {
    // Yarım yazılmış tarih silinmesin: metin yalnızca dışarıdan yeni bir tarih gelince değişir
    if (this.value && this.value.getTime() !== this.parse(this.text)?.getTime()) {
      this.text = `${pad(this.value.getDate())}.${pad(this.value.getMonth() + 1)}.${this.value.getFullYear()}`;
    }
  }

  onType(input: HTMLInputElement) {
    const digits = input.value.replace(/\D/g, '');
    this.text = input.value = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean).join('.');
    this.valueChange.emit(this.parse(this.text));
  }

  onPick(input: HTMLInputElement) {
    // Seçicideki "Sıfırla" alanı boşaltmasın; bazı telefonlar sınırların dışındaki günü de seçtirir
    if (input.value) {
      const picked = this.time ? new Date(input.value) : parseLocalDate(input.value);
      this.value = this.min && picked < this.min ? this.min : this.max && picked > this.max ? this.max : picked;
      this.valueChange.emit(this.value);
    }
    input.value = this.toText(this.value);
  }

  toText(date: Date | null): string {
    if (!date) return '';
    return this.time ? toLocalIso(date).slice(0, 16) : toLocalDate(date);
  }

  /** "05.03.2012" → tarih; eksikse, takvimde yoksa ya da sınırların dışındaysa null */
  private parse(text: string): Date | null {
    const [day, month, year] = text.split('.').map(Number);
    if (text.length !== 10) return null;
    const date = new Date(year, month - 1, day);
    const exists = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
    return exists && year >= 1900 && !(this.max && date > this.max) ? date : null;
  }
}
