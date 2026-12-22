import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AppLayoutComponent } from './layout/app.layout.component';
import { authGuard } from './core/auth/auth.guard';

const routes: Routes = [
    {
        // Giriş ekranı uygulama iskeleti (menü, üst bar) olmadan açılır
        path: 'login',
        loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
    },
    {
        path: '', component: AppLayoutComponent,
        canActivate: [authGuard],
        children: [
            {
                path: '',
                loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
            },
            {
                path: 'patients',
                loadComponent: () => import('./features/patients/patient-list/patient-list.component').then(m => m.PatientListComponent)
            },
            {
                path: 'patients/create',
                loadComponent: () => import('./features/patients/patient-create/patient-create.component').then(m => m.PatientCreateComponent)
            },
            {
                // Aynı form düzenleme modunda açılır
                path: 'patients/edit/:id',
                loadComponent: () => import('./features/patients/patient-create/patient-create.component').then(m => m.PatientCreateComponent)
            },
            {
                // Hasta etiketlerinin yönetimi: kategoriler ve alt kategoriler
                path: 'patients/categories',
                loadComponent: () => import('./features/categories/category-list/category-list.component').then(m => m.CategoryListComponent)
            },
            {
                path: 'patients/presentation/:id',
                loadComponent: () => import('./features/patients/patient-presentation/patient-presentation.component').then(m => m.PatientPresentationComponent)
            },
            {
                path: 'appointments',
                loadComponent: () => import('./features/appointments/appointment-list/appointment-list.component').then(m => m.AppointmentListComponent)
            },
            {
                path: 'appointments/create',
                loadComponent: () => import('./features/appointments/appointment-create/appointment-create.component').then(m => m.AppointmentCreateComponent)
            },
            {
                // Takvim: randevular + kişisel not, toplantı, görev ve hatırlatmalar
                path: 'planner',
                loadComponent: () => import('./features/planner/planner.component').then(m => m.PlannerComponent)
            }
        ]
    },
    { path: '**', redirectTo: '' }
];

@NgModule({
    imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled', onSameUrlNavigation: 'reload' })],
    exports: [RouterModule]
})
export class AppRoutingModule { }
