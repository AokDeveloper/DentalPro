import { Component } from '@angular/core';
import { NAV_ITEMS } from './nav-items';

/** Telefonda ekranın altındaki menü: başparmakla ulaşılır, ana ekrandan açınca iPhone'un alt çizgisinin üstünde durur. */
@Component({
    selector: 'app-bottomnav',
    template: `
        <nav class="ol-bottomnav" aria-label="Alt menü">
            <a *ngFor="let item of items" [routerLink]="item.route" routerLinkActive="active"
               [routerLinkActiveOptions]="{ exact: item.exact }" ariaCurrentWhenActive="page">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" [ngSwitch]="item.icon">
                    <g *ngSwitchCase="'home'"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></g>
                    <g *ngSwitchCase="'appointments'"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></g>
                    <g *ngSwitchCase="'patients'"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.7 3 2.4 3.5 5.2"/></g>
                    <g *ngSwitchCase="'planner'"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></g>
                </svg>
                <span>{{ item.label }}</span>
            </a>
        </nav>
    `
})
export class AppBottomNavComponent {
    readonly items = NAV_ITEMS;
}
