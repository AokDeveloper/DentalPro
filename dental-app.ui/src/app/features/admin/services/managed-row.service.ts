import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ConfirmationService, MessageService } from 'primeng/api';

import { getErrorMessage } from '../../../core/utils/http-error';
import { dangerConfirmation } from '../../../shared/confirm';
import { RowAction } from '../../../shared/row-actions/row-actions.component';

export interface ManagedRowOptions {
  name: string;
  isActive: boolean;
  rename: () => void;
  setActive: (isActive: boolean) => Observable<void>;
  /** Pasife almadan önceki sorunun başlığı, ör. "Kategoriyi pasife al" */
  confirmHeader: string;
  /** Pasife alınca ne olacağı; sonuna yeniden aktife alınabileceği eklenir */
  confirmMessage: string;
  /** Pasife alındıktan sonra hastalarda ne kaldığı, ör. "Hastalara verilmiş etiketler duruyor." */
  passiveNote: string;
  /** Değişiklikten sonra listeyi yeniler */
  changed: () => void;
}

/** Yönetici Paneli listelerindeki satırların ortak işlemleri: ad değiştirme, pasife ve yeniden aktife alma */
@Injectable({ providedIn: 'root' })
export class ManagedRowService {

  constructor(private messageService: MessageService, private confirmationService: ConfirmationService) {}

  actions(row: ManagedRowOptions): RowAction[] {
    return [
      { label: 'Adını değiştir', icon: 'pi pi-pencil', command: row.rename },
      { label: 'Pasife al', icon: 'pi pi-eye-slash', visible: row.isActive, command: () => this.confirmPassive(row) },
      { label: 'Aktife al', icon: 'pi pi-replay', visible: !row.isActive, command: () => this.setActive(row, true) }
    ];
  }

  /** Ad değiştirme isteğinin arkasına eklenir, başarılı olunca bildirim gösterir */
  notifyRenamed(oldName: string, newName: string) {
    return tap(() => this.messageService.add({ severity: 'success', summary: 'Ad değişti', detail: `“${oldName}” artık “${newName}”.` }));
  }

  private confirmPassive(row: ManagedRowOptions) {
    this.confirmationService.confirm({
      ...dangerConfirmation({
        header: row.confirmHeader,
        message: `${row.confirmMessage} İstediğinizde yeniden aktife alabilirsiniz.`,
        acceptLabel: 'Pasife al',
        accept: () => this.setActive(row, false)
      }),
      icon: 'pi pi-info-circle',
      acceptIcon: 'pi pi-eye-slash p-button-icon-left',
      acceptButtonStyleClass: 'ol-btn-ink'
    });
  }

  private setActive(row: ManagedRowOptions, isActive: boolean) {
    row.setActive(isActive).subscribe({
      next: () => {
        this.messageService.add(isActive
          ? { severity: 'success', summary: 'Aktife alındı', detail: `“${row.name}” hasta formunda yeniden seçilebilir.` }
          : { severity: 'success', summary: 'Pasife alındı', detail: `“${row.name}” hasta formundan kalktı. ${row.passiveNote}` });
        row.changed();
      },
      error: err => this.messageService.add({
        severity: 'error',
        summary: isActive ? 'Aktife alınamadı' : 'Pasife alınamadı',
        detail: getErrorMessage(err, 'Bir sorun oluştu, biraz sonra tekrar deneyin.'),
        life: 6000
      })
    });
  }
}
