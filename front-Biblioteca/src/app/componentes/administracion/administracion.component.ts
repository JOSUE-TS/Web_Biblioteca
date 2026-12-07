import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PaginacionComponent } from '../paginacion/paginacion.component';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../servicios/api.service';
import { AuthService } from '../../servicios/auth.service';
import { Multa, Prestamo, PrestamoActividad, Reserva, ResumenBiblioteca, Usuario } from '../../modelos/modelos';
import { ConfirmacionService } from '../../servicios/confirmacion.service';

type Modulo = 'multas-pagos' | 'reservas' | 'mis-reservas' | 'usuarios' | 'reportes' | 'autores' | 'editoriales';
@Component({ selector: 'app-administracion', imports: [FormsModule, DecimalPipe, RouterLink, PaginacionComponent], templateUrl: './administracion.component.html', styleUrl: './administracion.component.scss' })
export class AdministracionComponent implements OnInit {
  readonly meses = [
    { valor: '01', nombre: 'Enero' }, { valor: '02', nombre: 'Febrero' },
    { valor: '03', nombre: 'Marzo' }, { valor: '04', nombre: 'Abril' },
    { valor: '05', nombre: 'Mayo' }, { valor: '06', nombre: 'Junio' },
    { valor: '07', nombre: 'Julio' }, { valor: '08', nombre: 'Agosto' },
    { valor: '09', nombre: 'Septiembre' }, { valor: '10', nombre: 'Octubre' },
    { valor: '11', nombre: 'Noviembre' }, { valor: '12', nombre: 'Diciembre' },
  ];
  private readonly api = inject(ApiService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);
  modulo: Modulo = 'reportes';
  readonly multas = signal<Multa[]>([]);
  readonly reservas = signal<Reserva[]>([]);
  readonly filtroReservaMes = signal('');
  readonly filtroReservaAnio = signal('');
  readonly filtroReservaEstado = signal('');
  readonly resumen = signal<ResumenBiblioteca | null>(null);
  readonly actividad = signal<PrestamoActividad[]>([]);
  readonly registros = signal<{nombre: string; libros: number}[]>([]);
  readonly usuarios = signal<Usuario[]>([]);
  paginaActual = 1;
  tamanoPagina = 10;
  paginaHistorialPrestamos = 1;
  paginaHistorialReservas = 1;
  readonly usuarioHistorial = signal<Usuario | null>(null);
  readonly historialPrestamos = signal<Prestamo[]>([]);
  readonly historialReservas = signal<Reserva[]>([]);
  readonly historialCargando = signal(false);
  readonly historialError = signal('');
  readonly editandoUsuario = signal<number | null>(null);
  edicionUsuario: {nombre: string; apellido: string; email: string; rol: Usuario['rol']; clave: string} = {nombre: '', apellido: '', email: '', rol: 'LECTOR', clave: ''};
  readonly cargando = signal(false); readonly error = signal(''); readonly aviso = signal('');
  readonly busqueda = signal(''); readonly editando = signal('');
  nuevoNombre = '';
  usuario: {nombre: string; apellido: string; email: string; clave: string; rol: 'ADMIN' | 'LECTOR'} = {nombre: '', apellido: '', email: '', clave: '', rol: 'LECTOR'};
  ngOnInit() { this.route.url.subscribe(() => { this.modulo = (this.route.snapshot.data['modulo'] as Modulo) || 'reportes'; this.paginaActual = 1; this.cargar(); }); }
  get titulo() { return ({'multas-pagos': 'Multas y pagos', reservas: 'Reservas', 'mis-reservas': 'Mis reservas', usuarios: 'Usuarios', reportes: 'Reportes', autores: 'Autores', editoriales: 'Editoriales'})[this.modulo]; }
  get filtrados() { const q = this.busqueda().toLocaleLowerCase(); return this.registros().filter(x => x.nombre.toLocaleLowerCase().includes(q)); }
  get aniosReserva() { return [...new Set(this.reservas().map(r => r.fechaSolicitud.slice(0, 4)))].sort((a, b) => b.localeCompare(a)); }
  get reservasFiltradas() { return this.reservas().filter(r => (!this.filtroReservaMes() || r.fechaSolicitud.slice(5, 7) === this.filtroReservaMes()) && (!this.filtroReservaAnio() || r.fechaSolicitud.slice(0, 4) === this.filtroReservaAnio()) && (!this.filtroReservaEstado() || r.estado === this.filtroReservaEstado())); }
  get totalListaActual() {
    if (this.modulo === 'reportes') return this.actividad().length;
    if (this.modulo === 'multas-pagos') return this.multas().length;
    if (this.modulo === 'reservas') return this.reservasFiltradas.length;
    if (this.modulo === 'mis-reservas') return this.reservas().length;
    if (this.modulo === 'usuarios') return this.usuarios().length;
    return this.filtrados.length;
  }
  paginaSegura(total: number, pagina = this.paginaActual) { return Math.min(Math.max(1, pagina), Math.max(1, Math.ceil(total / this.tamanoPagina))); }
  paginar<T>(items: T[], pagina = this.paginaActual): T[] {
    const paginaSegura = this.paginaSegura(items.length, pagina);
    return items.slice((paginaSegura - 1) * this.tamanoPagina, paginaSegura * this.tamanoPagina);
  }
  cambiarTamanoPagina(tamano: number) { this.tamanoPagina = tamano; this.paginaActual = 1; this.paginaHistorialPrestamos = 1; this.paginaHistorialReservas = 1; }
  cambiarFiltroReservaMes(valor: string) { this.filtroReservaMes.set(valor); this.paginaActual = 1; }
  cambiarFiltroReservaAnio(valor: string) { this.filtroReservaAnio.set(valor); this.paginaActual = 1; }
  cambiarFiltroReservaEstado(valor: string) { this.filtroReservaEstado.set(valor); this.paginaActual = 1; }
  get cantidadPrestamosActivosHistorial() { return this.historialPrestamos().filter(p => !p.fechaDevolucion).length; }
  get cantidadReservasPendientesHistorial() { return this.historialReservas().filter(r => r.estado === 'PENDIENTE').length; }
  cargar() {
    this.error.set(''); this.aviso.set(''); this.cargando.set(true);
    const done = () => this.cargando.set(false);
    if (this.modulo === 'multas-pagos') this.api.multas().subscribe({next: x => {this.multas.set(x); done();}, error: () => {this.error.set('No se pudieron cargar multas y pagos.'); done();}});
    else if (this.modulo === 'reservas') this.api.reservas().subscribe({next: x => {this.reservas.set(x); done();}, error: () => {this.error.set('No se pudieron cargar las reservas.'); done();}});
    else if (this.modulo === 'mis-reservas') this.api.misReservas().subscribe({next: x => {this.reservas.set(x); done();}, error: () => {this.error.set('No se pudieron cargar tus reservas.'); done();}});
    else if (this.modulo === 'reportes') { this.api.resumenBiblioteca().subscribe({next: x => this.resumen.set(x), error: () => this.error.set('No se pudo cargar el resumen.')}); this.api.actividadPrestamos().subscribe({next: x => {this.actividad.set(x); done();}, error: () => {this.error.set('No se pudo cargar la actividad.'); done();}}); }
    else if (this.modulo === 'usuarios') this.api.usuarios().subscribe({next: x => {this.usuarios.set(x); done();}, error: () => {this.error.set('No se pudieron cargar los usuarios.'); done();}});
    else { const peticion = this.modulo === 'autores' ? this.api.autores() : this.api.editoriales(); peticion.subscribe({next: x => {this.registros.set(x); done();}, error: () => {this.error.set('No se pudo cargar el catálogo.'); done();}}); }
  }
  async pagar(m: Multa) {
    if (!await this.confirmacion.confirmar(`¿Confirmas el pago de S/ ${Number(m.monto).toFixed(2)} de la multa #${m.id}?`, 'Registrar pago', 'Sí, registrar pago')) return;
    this.api.pagarMulta(m.id).subscribe({next: () => {this.aviso.set('Pago registrado correctamente.'); this.cargar();}, error: e => this.error.set(e.error?.detail || e.error?.message || 'No se pudo registrar el pago.')});
  }
  async actualizarReserva(r: Reserva, estado: Reserva['estado']) {
    const accion = estado === 'ATENDIDA' ? 'crear el préstamo desde' : 'cancelar';
    if (!await this.confirmacion.confirmar(`¿Confirmas ${accion} la reserva #${r.id} de “${r.libro.titulo}”?`, estado === 'ATENDIDA' ? 'Aceptar reserva' : 'Cancelar reserva', estado === 'ATENDIDA' ? 'Aceptar y prestar' : 'Sí, cancelar')) return;
    this.api.cambiarEstadoReserva(r.id, estado).subscribe({next: () => {this.aviso.set(estado === 'ATENDIDA' ? 'Reserva atendida correctamente.': 'Reserva cancelada correctamente.'); this.cargar();}, error: e => this.error.set(e.error?.detail || e.error?.message || 'No se pudo actualizar la reserva.')});
  }
  async renombrar(nombre: string) {
    const nuevo = this.nuevoNombre.trim();
    if (!nuevo) {this.error.set('Escribe el nuevo nombre antes de guardar.'); return;}
    if (!await this.confirmacion.confirmar(`¿Cambiar “${nombre}” por “${nuevo}” en los libros asociados?`, 'Confirmar cambio', 'Sí, cambiar')) return;
    const req = this.modulo === 'autores' ? this.api.renombrarAutor(nombre, nuevo) : this.api.renombrarEditorial(nombre, nuevo);
    req.subscribe({next: () => {this.editando.set(''); this.nuevoNombre = ''; this.aviso.set('Cambios guardados correctamente.'); this.cargar();}, error: e => this.error.set(e.error?.detail || e.error?.message || 'No se pudo actualizar el registro.')});
  }
  async eliminar(nombre: string) {
    if (!await this.confirmacion.confirmar(`¿Eliminar «${nombre}» del catálogo? No se permite mientras tenga libros asociados.`, 'Eliminar registro', 'Sí, eliminar')) return;
    const req = this.modulo === 'autores' ? this.api.eliminarAutor(nombre) : this.api.eliminarEditorial(nombre);
    req.subscribe({next: () => {this.aviso.set('Registro eliminado.'); this.cargar();}, error: e => this.error.set(e.error?.detail || e.error?.message || 'No se puede eliminar porque tiene libros asociados.')});
  }
  async crearUsuario() {
    if (!this.usuario.nombre.trim() || !this.usuario.apellido.trim() || !this.usuario.email.trim() || this.usuario.clave.length < 8) {this.error.set('Completa los campos. La contraseña debe tener al menos 8 caracteres.'); return;}
    if (!await this.confirmacion.confirmar(`¿Confirmas crear la cuenta de ${this.usuario.nombre} ${this.usuario.apellido} con rol ${this.usuario.rol}?`, 'Crear usuario', 'Sí, crear')) return;
    this.api.crearUsuario(this.usuario).subscribe({next: () => {this.usuario = {nombre:'',apellido:'',email:'',clave:'',rol:'LECTOR'}; this.aviso.set('Usuario creado correctamente.'); this.cargar();}, error: e => this.error.set(e.error?.detail || e.error?.message || 'No se pudo crear el usuario.')});
  }
  editarUsuario(u: Usuario) {
    this.edicionUsuario = {nombre: u.nombre, apellido: u.apellido, email: u.email, rol: u.rol, clave: ''};
    this.editandoUsuario.set(u.id);
    this.error.set('');
  }
  cancelarEdicionUsuario() { this.editandoUsuario.set(null); this.edicionUsuario = {nombre: '', apellido: '', email: '', rol: 'LECTOR', clave: ''}; }
  async guardarEdicionUsuario(u: Usuario) {
    const datos = this.edicionUsuario;
    if (!datos.nombre.trim() || !datos.apellido.trim() || !datos.email.trim()) { this.error.set('Completa nombre, apellido y correo.'); return; }
    if (datos.clave && datos.clave.length < 8) { this.error.set('La nueva contraseña debe tener al menos 8 caracteres.'); return; }
    if (!await this.confirmacion.confirmar(`¿Guardar los cambios de ${datos.nombre} ${datos.apellido}?`, 'Editar usuario', 'Guardar cambios')) return;
    this.api.actualizarUsuario(u.id, {...datos, nombre: datos.nombre.trim(), apellido: datos.apellido.trim(), email: datos.email.trim(), clave: datos.clave || undefined}).subscribe({
      next: () => { this.cancelarEdicionUsuario(); this.cargar(); this.aviso.set('Usuario actualizado correctamente.'); },
      error: e => this.error.set(e.error?.detail || e.error?.message || 'No se pudo actualizar el usuario.'),
    });
  }
  async borrarUsuario(u: Usuario) {
    if (u.email.toLocaleLowerCase() === this.auth.email()?.toLocaleLowerCase()) { await this.confirmacion.informar('No puedes desactivar tu propia cuenta.'); return; }
    if (!await this.confirmacion.confirmar(`Se desactivará la cuenta de ${u.nombre} ${u.apellido}. No podrá iniciar sesión y sus datos e historial se conservarán.`, 'Desactivar usuario', 'Sí, desactivar')) return;
    this.api.borrarUsuario(u.id).subscribe({next: () => {this.cargar(); this.aviso.set('Usuario desactivado. Sus datos e historial permanecen guardados.');}, error: e => this.error.set(e.error?.detail || e.error?.message || 'No se pudo desactivar el usuario.')});
  }
  verHistorialUsuario(usuario: Usuario): void {
    this.usuarioHistorial.set(usuario);
    this.historialPrestamos.set([]);
    this.historialReservas.set([]);
    this.historialError.set('');
    this.paginaHistorialPrestamos = 1;
    this.paginaHistorialReservas = 1;
    this.historialCargando.set(true);
    forkJoin({ prestamos: this.api.prestamos(), reservas: this.api.reservas() }).subscribe({
      next: ({ prestamos, reservas }) => {
        this.historialPrestamos.set(prestamos.filter(p => p.usuario.id === usuario.id).sort((a, b) => b.fechaPrestamo.localeCompare(a.fechaPrestamo)));
        this.historialReservas.set(reservas.filter(r => r.usuario.id === usuario.id).sort((a, b) => b.fechaSolicitud.localeCompare(a.fechaSolicitud)));
        this.historialCargando.set(false);
      },
      error: e => {
        this.historialError.set(e.error?.detail || 'No se pudo cargar el historial de este usuario.');
        this.historialCargando.set(false);
      },
    });
  }
  cerrarHistorialUsuario(): void { this.usuarioHistorial.set(null); }
  manejarTeclaHistorial(event: KeyboardEvent): void {
    if (event.key === 'Escape') this.cerrarHistorialUsuario();
  }
  async cancelarMiReserva(r: Reserva) {
    if (r.estado !== 'PENDIENTE') return;
    if (!await this.confirmacion.confirmar(`¿Cancelar tu solicitud del libro “${r.libro.titulo}”?`, 'Cancelar reserva', 'Sí, cancelar')) return;
    this.api.cancelarMiReserva(r.id).subscribe({
      next: () => { this.cargar(); this.aviso.set('Reserva cancelada. El registro permanece en tu historial.'); },
      error: e => this.error.set(e.error?.detail || e.error?.message || 'No se pudo cancelar la reserva.'),
    });
  }
  hoy() { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
}
