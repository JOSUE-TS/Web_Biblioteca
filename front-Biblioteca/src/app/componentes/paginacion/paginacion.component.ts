import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-paginacion',
  standalone: true,
  template: `
    @if (total > tamano) {
      <nav class="pager" aria-label="Paginación de resultados">
        <span class="pager-range">{{ inicio }}–{{ fin }} de {{ total }}</span>
        <div class="pager-controls">
          <label>Mostrar
            <select [value]="tamano" (change)="cambiarTamano($any($event.target).value)" aria-label="Resultados por página">
              @for (opcion of opciones; track opcion) { <option [value]="opcion">{{ opcion }}</option> }
            </select>
          </label>
          <button type="button" (click)="cambiarPagina(paginaSegura - 1)" [disabled]="paginaSegura <= 1" aria-label="Página anterior">Anterior</button>
          <span class="pager-page">{{ paginaSegura }} / {{ paginasTotal }}</span>
          <button type="button" (click)="cambiarPagina(paginaSegura + 1)" [disabled]="paginaSegura >= paginasTotal" aria-label="Página siguiente">Siguiente</button>
        </div>
      </nav>
    }
  `,
  styles: [`
    :host { display: block; }
    .pager { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 15px; border:1px solid #e5dfd3; border-top:0; background:#fffef8; color:#77786d; font:11px 'DM Sans',Arial,sans-serif; }
    .pager-controls { display:flex; align-items:center; gap:8px; }
    .pager-controls label { display:flex; align-items:center; gap:6px; }
    .pager select,.pager button { min-height:30px; border:1px solid #ded8ca; background:#fffdf7; color:#454b45; padding:4px 8px; font:inherit; }
    .pager button { cursor:pointer; }
    .pager button:hover:not(:disabled) { background:#e9e3d6; }
    .pager button:disabled { color:#aaa79f; cursor:not-allowed; }
    .pager-page { min-width:42px; text-align:center; color:#343a35; font-variant-numeric:tabular-nums; }
    .pager :focus-visible { outline:2px solid #a94730; outline-offset:2px; }
    @media(max-width:560px) { .pager { align-items:flex-start; flex-direction:column; } .pager-controls { width:100%; justify-content:space-between; gap:5px; } .pager-controls label { font-size:0; } }
  `],
  host: { '[attr.data-ui]': '"paginacion"' },
})
export class PaginacionComponent {
  @Input() total = 0;
  @Input() pagina = 1;
  @Input() tamano = 10;
  @Input() opciones = [10, 25, 50];
  @Output() paginaChange = new EventEmitter<number>();
  @Output() tamanoChange = new EventEmitter<number>();

  get paginasTotal(): number { return Math.max(1, Math.ceil(this.total / this.tamano)); }
  get paginaSegura(): number { return Math.min(Math.max(1, this.pagina), this.paginasTotal); }
  get inicio(): number { return this.total === 0 ? 0 : (this.paginaSegura - 1) * this.tamano + 1; }
  get fin(): number { return Math.min(this.paginaSegura * this.tamano, this.total); }
  cambiarPagina(pagina: number): void { this.paginaChange.emit(Math.min(Math.max(1, pagina), this.paginasTotal)); }
  cambiarTamano(valor: string): void { this.tamanoChange.emit(Number(valor)); this.paginaChange.emit(1); }
}
