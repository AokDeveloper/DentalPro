import { Component, OnInit } from '@angular/core';
import { CommonModule, registerLocaleData } from '@angular/common';
import localeTr from '@angular/common/locales/tr';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { SkeletonModule } from 'primeng/skeleton';

import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';

// Tarihi Türkçe göstermek için (ör. 20 Aralık 2026, Pazar)
registerLocaleData(localeTr);

interface DashboardStats {
    patientCount: number;
    totalAppointmentCount: number;
    completedProcedureCount: number;
    todayAppointmentCount: number;
}

interface StatCard {
    title: string;
    key: keyof DashboardStats;
    icon: string;
    color: string;      // PrimeFlex renk adı (blue, purple, green, orange)
    hint: string;
    link: string;
}

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [CommonModule, RouterModule, SkeletonModule],
    template: `
    <div class="grid">
        <div class="col-12">
            <div class="card mb-0">
                <h5 class="mb-1">Hoş geldiniz{{ fullName ? ', ' + fullName : '' }}</h5>
                <span class="text-600">{{ today | date:'d MMMM y, EEEE':'':'tr' }}</span>
            </div>
        </div>

        <div class="col-12" *ngIf="error">
            <div class="card mb-0 text-red-500 flex align-items-center justify-content-between">
                <span><i class="pi pi-exclamation-circle mr-2"></i>İstatistikler yüklenemedi.</span>
                <button class="p-link text-primary font-medium" (click)="loadStats()">Tekrar dene</button>
            </div>
        </div>

        <div class="col-12 md:col-6 lg:col-3" *ngFor="let card of cards">
            <a [routerLink]="card.link" class="card mb-0 block text-color no-underline h-full stat-card">
                <div class="flex justify-content-between mb-3">
                    <div>
                        <span class="block text-500 font-medium mb-2 stat-title">{{ card.title }}</span>
                        <p-skeleton *ngIf="loading" width="4rem" height="1.75rem"></p-skeleton>
                        <div *ngIf="!loading" class="text-900 font-medium text-3xl">{{ stats ? stats[card.key] : '–' }}</div>
                    </div>
                    <div class="flex align-items-center justify-content-center border-round flex-shrink-0 bg-{{card.color}}-100" style="width:2.5rem;height:2.5rem">
                        <i class="pi {{card.icon}} text-{{card.color}}-500 text-xl"></i>
                    </div>
                </div>
                <span class="text-500 text-sm">{{ card.hint }}</span>
            </a>
        </div>
    </div>
    `,
    styles: [`.stat-title { min-height: 2.6em; line-height: 1.3; } .stat-card { transition: box-shadow .2s; } .stat-card:hover { box-shadow: 0 2px 8px rgba(0,0,0,.08); }`]
})
export class DashboardComponent implements OnInit {

    today = new Date();
    fullName = '';
    loading = true;
    error = false;
    stats: DashboardStats | null = null;

    cards: StatCard[] = [
        { title: 'Sisteme Kayıtlı Hasta', key: 'patientCount', icon: 'pi-users', color: 'blue', hint: 'Size kayıtlı hastalar', link: '/patients' },
        { title: 'Toplam Randevu', key: 'totalAppointmentCount', icon: 'pi-calendar', color: 'purple', hint: 'İptal edilenler hariç', link: '/appointments' },
        { title: 'Yapılan İşlem', key: 'completedProcedureCount', icon: 'pi-check-circle', color: 'green', hint: 'Tamamlanan randevular', link: '/appointments' },
        { title: 'Bugünkü Randevu', key: 'todayAppointmentCount', icon: 'pi-clock', color: 'orange', hint: 'Bugün planlanan randevular', link: '/appointments' }
    ];

    constructor(private http: HttpClient, private authService: AuthService) { }

    ngOnInit(): void {
        this.fullName = this.authService.getFullName();
        this.loadStats();
    }

    loadStats() {
        this.loading = true;
        this.error = false;
        this.http.get<DashboardStats>(environment.apiUrl + 'dashboard/stats').subscribe({
            next: (res) => {
                this.stats = res;
                this.loading = false;
            },
            error: () => {
                this.error = true;
                this.loading = false;
            }
        });
    }
}
