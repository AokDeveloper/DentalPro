import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { LogoComponent } from '../../../shared/logo/logo.component';
import { ArchWireComponent } from './arch-wire.component';

/** Oturum açmadan görülen ekranların ortak düzeni: bir yanda tanıtım alanı, öbür yanda giriş ya da kayıt formu */
@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterOutlet, ArchWireComponent, LogoComponent],
  template: `
    <main class="page">
      <section class="brand">
        <ol-logo class="logo"></ol-logo>
        <div class="hero">
          <ol-arch-wire></ol-arch-wire>
          <p class="lead">Bu uygulama <strong>Dt. Burcu KILIÇ</strong> için özel olarak tasarlanmıştır.</p>
        </div>
        <p class="org">Ankara Üniversitesi Diş Hekimliği Fakültesi<br />Ortodonti Anabilim Dalı</p>
      </section>
      <section class="side"><router-outlet></router-outlet></section>
    </main>
  `,
  styleUrl: './auth-layout.component.scss'
})
export class AuthLayoutComponent {}
