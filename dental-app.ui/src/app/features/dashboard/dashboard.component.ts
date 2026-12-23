import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';

import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';
import { onReturn } from '../../core/utils/resume';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { LoadErrorComponent } from '../../shared/load-error/load-error.component';
import { MessageListsComponent } from './message-lists/message-lists.component';
import { TodayCardComponent } from './today-card/today-card.component';
import { OpenTasksComponent } from '../planner/open-tasks/open-tasks.component';

interface DashboardStats {
    patientCount: number;
    totalAppointmentCount: number;
    completedProcedureCount: number;
    todayAppointmentCount: number;
}

interface StatCell {
    title: string;
    key: keyof DashboardStats;
    hint: string;
    link: string;
}

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [CommonModule, RouterModule, ButtonModule, SkeletonModule, PageHeaderComponent, LoadErrorComponent, MessageListsComponent, TodayCardComponent, OpenTasksComponent],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {

    now = new Date();
    greeting = '';

    stats: DashboardStats | null = null;
    statsLoading = true;
    statsError = false;

    readonly cells: StatCell[] = [
        { title: 'Sisteme kayıtlı hasta', key: 'patientCount', hint: 'Size kayıtlı hastalar', link: '/patients' },
        { title: 'Toplam randevu', key: 'totalAppointmentCount', hint: 'İptal edilenler hariç', link: '/appointments' },
        { title: 'Yapılan işlem', key: 'completedProcedureCount', hint: 'Tamamlanan randevular', link: '/appointments' },
        { title: 'Bugünkü randevu', key: 'todayAppointmentCount', hint: 'Bugün planlanan randevular', link: '/appointments' }
    ];

    constructor(private http: HttpClient, private authService: AuthService) {
        onReturn(() => { this.greet(); this.loadStats(true); });
    }

    ngOnInit(): void {
        this.greet();
        this.loadStats();
    }

    private greet() {
        this.now = new Date();
        const firstName = this.authService.getFullName().split(' ')[0];
        const hour = this.now.getHours();
        const word = hour >= 5 && hour < 12 ? 'Günaydın' : hour >= 12 && hour < 18 ? 'İyi günler' : 'İyi akşamlar';
        this.greeting = firstName ? `${word}, ${firstName}` : word;
    }

    /** quiet: sayılar yerinde dururken arkada yenilenir, yenilenemezse eskisi kalır */
    loadStats(quiet = false) {
        quiet &&= !!this.stats;
        this.statsLoading = !quiet;
        this.statsError = false;
        this.http.get<DashboardStats>(environment.apiUrl + 'dashboard/stats').subscribe({
            next: res => { this.stats = res; this.statsLoading = false; },
            error: () => { this.statsError = !quiet; this.statsLoading = false; }
        });
    }
}
