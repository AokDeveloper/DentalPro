import { Confirmation } from 'primeng/api';

export interface DangerConfirmationOptions {
  /** Pencere başlığı, ör. "Hastayı sil" */
  header: string;
  /** Ne olacağını anlatan düz metin */
  message: string;
  /** Kırmızı düğmenin yazısı, ör. "Kalıcı olarak sil" */
  acceptLabel: string;
  accept: () => void;
}

/**
 * Geri alınamayan işlemler (silme gibi) için standart onay sorusu.
 * Kırmızı düğme işi yapar; açılışta odak "Vazgeç"tedir, yanlışlıkla Enter'a basmak bir şey silmez.
 * Kullanım: this.confirmationService.confirm(dangerConfirmation({ ... }))
 */
export function dangerConfirmation(options: DangerConfirmationOptions): Confirmation {
  return {
    header: options.header,
    message: options.message,
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: options.acceptLabel,
    acceptIcon: 'pi pi-trash p-button-icon-left',
    rejectLabel: 'Vazgeç',
    acceptButtonStyleClass: 'p-button-danger',
    rejectButtonStyleClass: 'p-button-text p-button-secondary',
    defaultFocus: 'reject',
    accept: options.accept
  };
}
