import { Component, ElementRef, ViewChild, ViewContainerRef } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { OverlayPanel } from 'primeng/overlaypanel';
import { LayoutService } from './service/app.layout.service';
import { AuthService, MyProfile } from '../core/auth/auth.service';
import { ADMIN_NAV_ITEM, NAV_ITEMS } from './nav-items';
import { initialsOf } from '../core/utils/text';

@Component({
    selector: 'app-topbar',
    templateUrl: './app.topbar.component.html'
})
export class AppTopBarComponent {

    readonly isAdmin = this.authService.isAdmin();
    readonly navItems = this.isAdmin ? [...NAV_ITEMS, ADMIN_NAV_ITEM] : NAV_ITEMS;

    @ViewChild('profilePanel') profilePanel!: OverlayPanel;
    @ViewChild('profileButton') profileButton!: ElementRef;
    /** Şifre değiştirme penceresinin ekleneceği yer */
    @ViewChild('passwordDialogHost', { read: ViewContainerRef }) passwordDialogHost!: ViewContainerRef;
    profileLoading = false;
    profileError = '';
    profile: MyProfile | null = null;

    constructor(public layoutService: LayoutService, private authService: AuthService, router: Router) {
        // Başka sayfaya geçince profil menüsü ve şifre penceresi açık kalmasın
        router.events
            .pipe(filter(e => e instanceof NavigationStart), takeUntilDestroyed())
            .subscribe(() => {
                this.profilePanel?.hide();
                this.passwordDialogHost?.clear();
            });
    }

    // Üst barda gösterilen ad soyad (oturum anahtarından okunur)
    get fullName(): string {
        return this.authService.getFullName();
    }

    get initials(): string {
        return initialsOf(this.profile?.fullName || this.fullName);
    }

    openProfile(event: Event) {
        this.profilePanel.toggle(event, this.profileButton.nativeElement);
        if (this.profile || this.profileLoading) return; // bilgiler oturum boyunca değişmez, tekrar istemeye gerek yok
        this.profileLoading = true;
        this.profileError = '';
        this.authService.getMyProfile().subscribe({
            next: (res) => {
                this.profile = res;
                this.profileLoading = false;
            },
            error: () => {
                this.profileError = 'Profil bilgileri yüklenemedi.';
                this.profileLoading = false;
            }
        });
    }

    async changePassword() {
        this.profilePanel.hide();
        // Az kullanıldığı için pencerenin kodu uygulama açılırken değil, ilk istendiğinde yüklenir
        const { ChangePasswordComponent } = await import('../features/auth/change-password/change-password.component');
        this.passwordDialogHost.clear();
        const dialog = this.passwordDialogHost.createComponent(ChangePasswordComponent);
        dialog.setInput('email', this.profile?.email ?? '');
        dialog.instance.closed.subscribe(() => dialog.destroy());
    }

    onLogout() {
        this.profilePanel?.hide();
        this.profile = null;
        this.authService.logout();
    }
}
