import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PaginacionComponent } from '../../paginacion/paginacion.component';
import { ApiService } from '../../../servicios/api.service';
import { Categoria } from '../../../modelos/modelos';
import { AuthService } from '../../../servicios/auth.service';
import { ConfirmacionService } from '../../../servicios/confirmacion.service';

@Component({
  selector: 'app-gestion-categorias',
  imports: [ReactiveFormsModule, RouterLink, PaginacionComponent],
  templateUrl: './gestion-categorias.component.html',
  styleUrl: './gestion-categorias.component.scss',
})
export class GestionCategoriasComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly confirmacion = inject(ConfirmacionService);
  readonly auth = inject(AuthService);
  categorias: Categoria[] = [];
  paginaActual = 1;
  tamanoPagina = 10;
  get paginaSegura(): number { return Math.min(this.paginaActual, Math.max(1, Math.ceil(this.categorias.length / this.tamanoPagina))); }
  get categoriasPagina(): Categoria[] { return this.categorias.slice((this.paginaSegura - 1) * this.tamanoPagina, this.paginaSegura * this.tamanoPagina); }
  editando?: number;
  cargando = true;
  guardando = false;
  error = '';
  mensaje = '';
  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(80)]],
    descripcion: ['', [Validators.maxLength(240)]],
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.api.categorias().subscribe({
      next: (categorias) => {
        this.categorias = categorias;
        this.paginaActual = Math.min(this.paginaActual, Math.max(1, Math.ceil(this.categorias.length / this.tamanoPagina)));
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar las categorías.';
        this.cargando = false;
        this.cdr.markForCheck();
      },
    });
  }
  cambiarTamanoPagina(tamano: number): void { this.tamanoPagina = tamano; this.paginaActual = 1; }

  editar(categoria: Categoria): void {
    this.editando = categoria.id;
    this.mensaje = '';
    this.error = '';
    this.form.setValue({
      nombre: categoria.nombre,
      descripcion: categoria.descripcion ?? '',
    });
  }

  cancelarEdicion(): void {
    this.editando = undefined;
    this.form.reset();
    this.error = '';
  }

  async guardar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const accion = this.editando ? 'actualizar' : 'crear';
    if (!await this.confirmacion.confirmar(`¿Confirmas ${accion} esta categoría?`)) return;
    this.guardando = true;
    this.error = '';
    this.mensaje = '';
    const datos = this.form.getRawValue();
    this.api
      .guardarCategoria(
        { nombre: datos.nombre.trim(), descripcion: datos.descripcion.trim() || undefined },
        this.editando,
      )
      .subscribe({
        next: () => {
          this.guardando = false;
          this.mensaje = this.editando ? 'Categoría actualizada.' : 'Categoría creada.';
          this.cancelarEdicion();
          this.cargar();
          this.cdr.markForCheck();
        },
        error: (e) => {
          this.guardando = false;
          this.error =
            e.status === 409
              ? 'Ya existe una categoría con ese nombre.'
            : e.error?.detail || 'No se pudo guardar la categoría. Revisa los datos e inténtalo de nuevo.';
          this.cdr.markForCheck();
        },
      });
  }

  async borrar(categoria: Categoria): Promise<void> {
    if (!await this.confirmacion.confirmar(`¿Eliminar la categoría “${categoria.nombre}”?`, 'Eliminar categoría', 'Sí, eliminar')) return;
    this.error = '';
    this.mensaje = '';
    this.api.borrarCategoria(categoria.id).subscribe({
      next: () => {
        this.mensaje = 'Categoría eliminada.';
        if (this.editando === categoria.id) this.cancelarEdicion();
        this.cargar();
      },
      error: (e) => {
        this.error =
          e.status === 409
            ? 'No se puede eliminar: hay libros que usan esta categoría.'
          : e.error?.detail || 'No se pudo eliminar la categoría.';
        this.cdr.markForCheck();
      },
    });
  }
}
