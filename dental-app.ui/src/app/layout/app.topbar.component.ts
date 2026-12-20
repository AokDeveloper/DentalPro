import { Component, ElementRef, ViewChild } from '@angular/core';
import { MenuItem } from 'primeng/api';
import { LayoutService } from "./service/app.layout.service";
import { AuthService, MyProfile } from '../core/auth/auth.service';

@Component({
    selector: 'app-topbar',
    templateUrl: './app.topbar.component.html'
})
export class AppTopBarComponent {

    items!: MenuItem[];

    @ViewChild('menubutton') menuButton!: ElementRef;

    @ViewChild('topbarmenubutton') topbarMenuButton!: ElementRef;

    @ViewChild('topbarmenu') menu!: ElementRef;

    // Profil penceresi
    profileVisible = false;
    profileLoading = false;
    profileError = '';
    profile: MyProfile | null = null;

    // 🌟 AuthService'i buraya inject ettik
    constructor(public layoutService: LayoutService, private authService: AuthService) { }

    // Üst barda profil ikonunun solunda gösterilen ad soyad (token'dan okunur)
    get fullName(): string {
        return this.authService.getFullName();
    }

    get initials(): string {
        const name = this.profile?.fullName || this.fullName;
        return name.split(' ').filter(p => p).slice(0, 2).map(p => p[0].toLocaleUpperCase('tr-TR')).join('');
    }

    openProfile() {
        this.profileVisible = true;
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

    // 🌟 HTML'den çağıracağımız çıkış fonksiyonu
    onLogout() {
        this.profileVisible = false;
        this.profile = null;
        this.authService.logout();
    }
}