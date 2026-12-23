import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AppLayoutComponent } from './layout/app.layout.component';
import { adminGuard, authGuard } from './core/auth/auth.guard';

const routes: Routes = [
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
            },
            {
                // Yönetici Paneli: bütün kullanıcıları etkileyen ayarlar, yalnızca admin açabilir. Sunucudaki karşılığı AdminGroup'tur.
                path: 'admin',
                canActivate: [adminGuard],
                loadComponent: () => import('./features/admin/admin.component').then(m => m.AdminComponent),
                children: [
                    { path: '', pathMatch: 'full', redirectTo: 'users' },
                    {
                        path: 'users',
                        loadComponent: () => import('./features/admin/user-list/user-list.component').then(m => m.UserListComponent)
                    },
                    {
                        path: 'supervisors',
                        loadComponent: () => import('./features/admin/supervisor-list/supervisor-list.component').then(m => m.SupervisorListComponent)
                    },
                    {
                        path: 'categories',
                        loadComponent: () => import('./features/admin/category-list/category-list.component').then(m => m.CategoryListComponent)
                    }
                ]
            }
        ]
    },
    {
        // Oturum açmadan görülen ekranlar uygulama iskeleti (menü, üst bar) olmadan açılır.
        // Boş adres ana sayfayı açsın diye uygulamanın rotasından sonra gelir.
        path: '',
        loadComponent: () => import('./features/auth/auth-layout/auth-layout.component').then(m => m.AuthLayoutComponent),
        children: [
            {
                path: 'login',
                loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
            },
            {
                path: 'register',
                loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent)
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
