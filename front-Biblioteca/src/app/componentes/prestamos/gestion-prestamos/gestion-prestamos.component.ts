import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { PaginacionComponent } from '../../paginacion/paginacion.component';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../servicios/api.service';
import { Libro, Prestamo, Usuario } from '../../../modelos/modelos';
import { ConfirmacionService } from '../../../servicios/confirmacion.service';

@Component({
  selector: 'app-gestion-prestamos',
  imports: [ReactiveFormsModule, FormsModule, PaginacionComponent],
  templateUrl: './gestion-prestamos.component.html',
  styleUrl: './gestion-prestamos.component.scss',
})
export class GestionPrestamosComponent implements OnInit {
  readonly meses = [
    { valor: '01', nombre: 'Enero' }, { valor: '02', nombre: 'Febrero' },
    { valor: '03', nombre: 'Marzo' }, { valor: '04', nombre: 'Abril' },
    { valor: '05', nombre: 'Mayo' }, { valor: '06', nombre: 'Junio' },
    { valor: '07', nombre: 'Julio' }, { valor: '08', nombre: 'Agosto' },
    { valor: '09', nombre: 'Septiembre' }, { valor: '10', nombre: 'Octubre' },
    { valor: '11', nombre: 'Noviembre' }, { valor: '12', nombre: 'Diciembre' },
  ];
  private api = inject(ApiService);
  private readonly confirmacion = inject(ConfirmacionService);
  private fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  prestamos: Prestamo[] = [];
  usuarios: Usuario[] = [];
  libros: Libro[] = [];
  filtroLibro = '';
  filtroUsuario = '';
  filtroMes = '';
  filtroAnio = '';
  filtroEstado = '';
  paginaActual = 1;
  tamanoPagina = 10;
  cargando = true;
  error = '';
  ok = '';
  modal = false;
  devolucionModal = false;
  prestamoParaDevolver: Prestamo | null = null;
  huboIncidencia = false;
  errorDevolucion = '';
  form = this.fb.nonNullable.group({
    libroId: ['', [Validators.required]],
    usuarioId: ['', [Validators.required]],
    fechaPrestamo: [this.fechaActual(), [Validators.required]],
    observacion: [''],
  });
  devolucionForm = this.fb.nonNullable.group({
    fechaDevolucion: [this.fechaActual(), [Validators.required]],
    horaDevolucion: [this.horaActual(), [Validators.required]],
    incidenciaDevolucion: ['', [Validators.maxLength(500)]],
  });
  readonly hoy = (() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  })();
  readonly maxFecha = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  })();
  get fechaEstimadaAutomatica(): string {
    const [year, month, day] = this.form.controls.fechaPrestamo.value.split('-').map(Number);
    if (!year || !month || !day) return '';
    return new Date(Date.UTC(year, month - 1, day + 15)).toISOString().slice(0, 10);
  }
  get horaMaximaDevolucion(): string { return this.devolucionForm.controls.fechaDevolucion.value === this.hoy ? this.horaActual() : '23:59'; }
  private fechaActual(): string {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }
  private horaActual(): string {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(11, 16);
  }
  ngOnInit(): void {
    this.cargar();
    this.api.usuarios().subscribe({
      next: (d) => {
        this.usuarios = d.filter((u) => u.rol === 'LECTOR');
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar usuarios.';
        this.cdr.markForCheck();
      },
    });
    this.api.libros().subscribe({
      next: (d) => {
        this.libros = d.filter((l) => l.ejemplaresDisponibles > 0);
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar los libros disponibles.';
        this.cdr.markForCheck();
      },
    });
  }
  cargar(): void {
    this.cargando = true;
    this.api.prestamos().subscribe({
      next: (d) => {
        this.prestamos = d.sort((a, b) => b.id - a.id);
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudieron cargar los préstamos.';
        this.cargando = false;
        this.cdr.markForCheck();
      },
    });
  }
  get activos(): number {
    return this.prestamos.filter((p) => !p.fechaDevolucion).length;
  }
  get aniosPrestamo(): string[] {
    return [...new Set(this.prestamos.map((p) => p.fechaPrestamo.slice(0, 4)))].sort((a, b) => b.localeCompare(a));
  }
  get prestamosFiltrados(): Prestamo[] {
    return this.prestamos.filter((p) => {
      const estado = this.estadoPrestamo(p);
      return (!this.filtroMes || p.fechaPrestamo.slice(5, 7) === this.filtroMes)
        && (!this.filtroAnio || p.fechaPrestamo.slice(0, 4) === this.filtroAnio)
        && (!this.filtroEstado || estado === this.filtroEstado);
    });
  }
  get paginaSegura(): number { return Math.min(this.paginaActual, Math.max(1, Math.ceil(this.prestamosFiltrados.length / this.tamanoPagina))); }
  get prestamosPagina(): Prestamo[] { return this.prestamosFiltrados.slice((this.paginaSegura - 1) * this.tamanoPagina, this.paginaSegura * this.tamanoPagina); }
  cambiarTamanoPagina(tamano: number): void { this.tamanoPagina = tamano; this.paginaActual = 1; }
  estadoPrestamo(p: Prestamo): 'ACTIVO' | 'VENCIDO' | 'DEVUELTO' {
    if (p.fechaDevolucion) return 'DEVUELTO';
    return p.fechaEstimada < this.hoy ? 'VENCIDO' : 'ACTIVO';
  }
  get librosFiltrados(): Libro[] {
    const q = this.filtroLibro.trim().toLocaleLowerCase();
    return this.libros.filter((l) => `${l.titulo} ${l.autor} ${l.isbn ?? ''}`.toLocaleLowerCase().includes(q));
  }
  get usuariosFiltrados(): Usuario[] {
    const q = this.filtroUsuario.trim().toLocaleLowerCase();
    return this.usuarios.filter((u) => `${u.nombre} ${u.apellido} ${u.codigo} ${u.email}`.toLocaleLowerCase().includes(q));
  }
  async registrar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    if (!await this.confirmacion.confirmar(`¿Confirmas prestar el libro el ${v.fechaPrestamo}? La devolución quedará para el ${this.fechaEstimadaAutomatica} (15 días después).`, 'Registrar préstamo', 'Sí, prestar')) return;
    this.api
      .crearPrestamo({
        libroId: Number(v.libroId),
        usuarioId: Number(v.usuarioId),
        fechaPrestamo: v.fechaPrestamo,
        observacion: v.observacion,
      })
      .subscribe({
        next: () => {
          this.modal = false;
          this.form.reset();
          this.ok = 'Préstamo registrado correctamente.';
          this.cdr.markForCheck();
          this.cargar();
        },
        error: (e) => {
          this.error =
            e.error?.detail || 'No se pudo registrar el préstamo.';
          this.cdr.markForCheck();
        },
      });
  }
  abrirDevolucion(p: Prestamo): void {
    this.prestamoParaDevolver = p;
    this.devolucionForm.reset({fechaDevolucion: this.fechaActual(), horaDevolucion: this.horaActual(), incidenciaDevolucion: ''});
    this.huboIncidencia = false;
    this.errorDevolucion = '';
    this.ok = '';
    this.devolucionModal = true;
  }
  cerrarDevolucion(): void {
    this.devolucionModal = false;
    this.prestamoParaDevolver = null;
  }
  cambiarIncidencia(hubo: boolean): void {
    this.huboIncidencia = hubo;
    if (!hubo) this.devolucionForm.controls.incidenciaDevolucion.setValue('');
  }
  registrarDevolucion(): void {
    const prestamo = this.prestamoParaDevolver;
    if (!prestamo) return;
    if (this.devolucionForm.invalid) {
      this.devolucionForm.markAllAsTouched();
      this.errorDevolucion = 'Completa la fecha y hora de devolución.';
      return;
    }
    const datos = this.devolucionForm.getRawValue();
    if (datos.fechaDevolucion < prestamo.fechaPrestamo || datos.fechaDevolucion > this.hoy) {
      this.errorDevolucion = 'La fecha debe estar entre el día del préstamo y hoy.';
      return;
    }
    if (datos.fechaDevolucion === this.hoy && datos.horaDevolucion > this.horaActual()) {
      this.errorDevolucion = 'La hora de devolución no puede ser futura.';
      return;
    }
    if (this.huboIncidencia && !datos.incidenciaDevolucion.trim()) {
      this.errorDevolucion = 'Describe brevemente la incidencia para registrarla.';
      return;
    }
    this.errorDevolucion = '';
    this.api.devolver(prestamo.id, {
      fechaDevolucion: datos.fechaDevolucion,
      horaDevolucion: datos.horaDevolucion,
      incidenciaDevolucion: this.huboIncidencia ? datos.incidenciaDevolucion.trim() : undefined,
    }).subscribe({
      next: () => {
        this.cerrarDevolucion();
        this.ok = 'Devolución registrada con fecha, hora e incidencia.';
        this.cdr.markForCheck();
        this.cargar();
      },
      error: (e) => {
        this.errorDevolucion = e.error?.detail || 'No se pudo registrar la devolución.';
        this.cdr.markForCheck();
      },
    });
  }
}
