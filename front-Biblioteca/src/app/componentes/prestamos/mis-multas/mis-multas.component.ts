import { DecimalPipe } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Multa } from '../../../modelos/modelos';
import { ApiService } from '../../../servicios/api.service';
import { PaginacionComponent } from '../../paginacion/paginacion.component';

@Component({
  selector: 'app-mis-multas',
  imports: [DecimalPipe, RouterLink, PaginacionComponent],
  template: `
    <section class="page">
      <header>
        <div>
          <span class="eyebrow">MI ACTIVIDAD</span>
          <h1>Mis multas</h1>
          <p>Consulta los cargos por retraso asociados a tus préstamos.</p>
        </div>
        <a routerLink="/mis-prestamos">Ver mis préstamos →</a>
      </header>

      @if (error) { <p class="notice error" role="alert">{{ error }}</p> }
      @if (cargando) {
        <div class="empty" aria-live="polite">Consultando tus multas…</div>
      } @else if (!multas.length) {
        <div class="empty">
          <span class="check" aria-hidden="true">✓</span>
          <h2>No tienes multas registradas</h2>
          <p>Si se genera una multa por devolución tardía, aparecerá aquí.</p>
        </div>
      } @else {
        <div class="summary">
          <article><span>Multas pendientes</span><strong>{{ pendientes.length }}</strong></article>
          <article><span>Monto pendiente</span><strong>S/ {{ montoPendiente | number:'1.2-2' }}</strong></article>
          <article><span>Multas pagadas</span><strong>{{ pagadas.length }}</strong></article>
        </div>
        @if (pendientes.length) {
          <p class="notice warning" role="status">Tienes multas pendientes. Debes pagarlas para poder solicitar nuevas reservas.</p>
        }
        <div class="table-wrap">
          <table>
            <thead><tr><th>Préstamo / libro</th><th>Fecha de emisión</th><th>Monto</th><th>Estado</th><th>Fecha de pago</th></tr></thead>
            <tbody>
              @for (m of multasPagina; track m.id) {
                <tr>
                  <td><span class="book-title">{{ m.prestamo.libro.titulo }}</span><small>Préstamo #{{ m.prestamo.id }} · devolución prevista {{ m.prestamo.fechaEstimada }}</small></td>
                  <td>{{ m.fechaEmision }}</td>
                  <td class="amount">S/ {{ m.monto | number:'1.2-2' }}</td>
                  <td><span class="pill" [class.pending]="m.estado === 'PENDIENTE'">{{ m.estado === 'PENDIENTE' ? 'Pendiente' : 'Pagada' }}</span></td>
                  <td>{{ m.fechaPago || '—' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="empty-row">No hay multas en esta página.</td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-paginacion [total]="multas.length" [pagina]="paginaSegura" [tamano]="tamanoPagina"
          (paginaChange)="paginaActual = $event" (tamanoChange)="cambiarTamanoPagina($event)"></app-paginacion>
      }
    </section>
  `,
  styles: [`
    :host{display:block}.page{max-width:1100px;margin:auto;padding:clamp(30px,5vw,64px)}
    header{display:flex;justify-content:space-between;align-items:end;gap:20px;border-bottom:1px solid #bdb5a5;padding-bottom:25px;margin-bottom:28px}
    .eyebrow{font:600 10px 'DM Sans',sans-serif;letter-spacing:.16em;color:#a94730}
    h1{font:500 clamp(36px,5vw,56px)/1.1 'Shippori Mincho',Georgia,serif;margin:9px 0;color:#202723;letter-spacing:-.04em}
    header p,.empty p{color:#686c66;font:13px 'DM Sans',sans-serif;margin:0}
    a{color:#a33620;text-decoration:none;font:600 12px 'DM Sans',sans-serif}
    .summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:24px 0}
    .summary article{background:#fff;border:1px solid #ded8ca;padding:18px 20px;display:grid;gap:9px}
    .summary span{font:11px 'DM Sans',sans-serif;color:#686c66}.summary strong{font:500 25px 'Shippori Mincho',Georgia,serif;color:#202723}
    .notice{padding:13px 16px;font:13px 'DM Sans',sans-serif;margin:18px 0}.warning{background:#fff3df;color:#80551f;border:1px solid #efd8aa}.error{background:#f6e7e2;color:#873d2c}
    .table-wrap{overflow:auto;background:#fff;border:1px solid #ded8ca}table{width:100%;border-collapse:collapse;text-align:left;font:12px 'DM Sans',sans-serif;color:#343a35}
    th{background:#f0ede4;color:#66695f;font-size:10px;letter-spacing:.12em;text-transform:uppercase}th,td{padding:15px 17px;border-bottom:1px solid #e5e0d5;white-space:nowrap}
    td small{display:block;margin-top:5px;color:#777;font-size:10px}.book-title{font:500 16px 'Shippori Mincho',Georgia,serif;white-space:normal}.amount{font-weight:600}
    .pill{display:inline-block;padding:5px 9px;background:#e9eee5;color:#526a49;font-size:10px}.pill.pending{background:#f5e9da;color:#96532f}
    .empty{padding:52px 20px;text-align:center;background:#fff;border:1px dashed #d8d1c3;color:#686c66}.empty h2{font:500 23px 'Shippori Mincho',Georgia,serif;color:#202723;margin:10px 0 6px}.check{display:grid;place-items:center;width:34px;height:34px;margin:auto;border:1px solid #78916d;border-radius:50%;color:#58734f;font-size:20px}.empty-row{text-align:center;color:#777}
    @media(max-width:650px){header{align-items:flex-start;flex-direction:column}.summary{grid-template-columns:1fr}.page{padding:25px 18px}}
  `],
})
export class MisMultasComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly cdr = inject(ChangeDetectorRef);
  multas: Multa[] = [];
  cargando = true;
  error = '';
  paginaActual = 1;
  tamanoPagina = 10;

  get pendientes(): Multa[] { return this.multas.filter(m => m.estado === 'PENDIENTE'); }
  get pagadas(): Multa[] { return this.multas.filter(m => m.estado === 'PAGADA'); }
  get montoPendiente(): number { return this.pendientes.reduce((total, multa) => total + multa.monto, 0); }
  get paginaSegura(): number { return Math.min(this.paginaActual, Math.max(1, Math.ceil(this.multas.length / this.tamanoPagina))); }
  get multasPagina(): Multa[] { return this.multas.slice((this.paginaSegura - 1) * this.tamanoPagina, this.paginaSegura * this.tamanoPagina); }

  ngOnInit(): void {
    this.api.misMultas().subscribe({
      next: multas => { this.multas = multas; this.cargando = false; this.cdr.markForCheck(); },
      error: () => { this.error = 'No se pudieron cargar tus multas. Vuelve a iniciar sesión e inténtalo nuevamente.'; this.cargando = false; this.cdr.markForCheck(); },
    });
  }

  cambiarTamanoPagina(tamano: number): void { this.tamanoPagina = tamano; this.paginaActual = 1; }
}
