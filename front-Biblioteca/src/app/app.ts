import { Component, effect, inject, OnInit } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './servicios/auth.service';
import { ConfirmacionService } from './servicios/confirmacion.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  readonly auth = inject(AuthService);
  readonly confirmacion = inject(ConfirmacionService);
  private readonly router = inject(Router);
  constructor() {
    effect(() => {
      if (this.confirmacion.dialogo()) {
        queueMicrotask(() => document.querySelector<HTMLButtonElement>('[data-confirm-action]')?.focus());
      }
    });
  }

  ngOnInit(): void {
    if (this.auth.autenticado() && !this.auth.nombre()) {
      this.auth.cargarPerfil().subscribe({ error: () => undefined });
    }
  }

  manejarTecladoDialogo(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.confirmacion.resolverDialogo(false);
      return;
    }
    if (event.key !== 'Tab') return;
    const botones = Array.from(document.querySelectorAll<HTMLButtonElement>('.confirm-dialog button:not([disabled])'));
    if (botones.length === 0) return;
    const primero = botones[0];
    const ultimo = botones[botones.length - 1];
    if (event.shiftKey && document.activeElement === primero) {
      event.preventDefault();
      ultimo.focus();
    } else if (!event.shiftKey && document.activeElement === ultimo) {
      event.preventDefault();
      primero.focus();
    }
  }
  get breadcrumb(): string {
    if (this.router.url.startsWith('/multas-pagos')) return 'CIRCULACIÓN / MULTAS Y PAGOS';
    if (this.router.url.startsWith('/reservas')) return 'CIRCULACIÓN / RESERVAS';
    if (this.router.url.startsWith('/usuarios')) return 'ADMINISTRACIÓN / USUARIOS';
    if (this.router.url.startsWith('/reportes')) return 'ADMINISTRACIÓN / REPORTES';
    if (this.router.url.startsWith('/autores')) return 'CATÁLOGO / AUTORES';
    if (this.router.url.startsWith('/editoriales')) return 'CATÁLOGO / EDITORIALES';
    if (this.router.url.startsWith('/prestamos')) return 'CIRCULACIÓN / PRÉSTAMOS';
    if (this.router.url.startsWith('/mis-prestamos')) return 'MI ACTIVIDAD / PRÉSTAMOS';
    if (this.router.url.startsWith('/mis-reservas')) return 'MI ACTIVIDAD / RESERVAS';
    if (this.router.url.startsWith('/mis-multas')) return 'MI ACTIVIDAD / MULTAS';
    if (this.router.url.startsWith('/categorias')) return 'COLECCIÓN / CATEGORÍAS';
    if (this.router.url.startsWith('/libros/editar')) return 'COLECCIÓN / EDICIÓN';
    if (this.router.url.startsWith('/libros/nuevo')) return 'COLECCIÓN / REGISTRO';
    return '01 / PORTADA';
  }
  salir(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
