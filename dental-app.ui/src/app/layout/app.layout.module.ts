import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { RouterModule } from '@angular/router';
import { OverlayPanelModule } from 'primeng/overlaypanel';
import { ButtonModule } from 'primeng/button';
import { AppLayoutComponent } from './app.layout.component';
import { AppTopBarComponent } from './app.topbar.component';
import { AppBottomNavComponent } from './app.bottomnav.component';
import { AppFooterComponent } from './app.footer.component';
import { LogoComponent } from '../shared/logo/logo.component';
import { SHEET_DIALOG } from '../shared/sheet/phone-sheet.directive';

@NgModule({
    declarations: [
        AppLayoutComponent,
        AppTopBarComponent,
        AppBottomNavComponent,
        AppFooterComponent
    ],
    imports: [
        BrowserModule,
        BrowserAnimationsModule,
        RouterModule,
        OverlayPanelModule,
        ButtonModule,
        LogoComponent,
        SHEET_DIALOG
    ],
    exports: [AppLayoutComponent]
})
export class AppLayoutModule { }
