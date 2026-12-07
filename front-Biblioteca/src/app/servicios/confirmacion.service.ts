import { Injectable, signal } from '@angular/core';

export interface DialogoConfirmacion {
  titulo: string;
  mensaje: string;
  accion: string;
  tipo: 'confirmacion' | 'informacion' | 'exito';
}

@Injectable({ providedIn: 'root' })
export class ConfirmacionService {
  readonly dialogo = signal<DialogoConfirmacion | null>(null);
  private resolver: ((aceptado: boolean) => void) | null = null;

  confirmar(mensaje: string, titulo = 'Confirmación', accion = 'Sí, continuar'): Promise<boolean> {
    return this.abrir({ titulo, mensaje, accion, tipo: 'confirmacion' });
  }

  informar(mensaje: string, titulo = 'Aviso'): Promise<boolean> {
    return this.abrir({ titulo, mensaje, accion: 'Entendido', tipo: 'informacion' });
  }

  exito(mensaje: string, titulo = 'Operación completada'): Promise<boolean> {
    return this.abrir({ titulo, mensaje, accion: 'Entendido', tipo: 'exito' });
  }

  resolverDialogo(aceptado: boolean): void {
    const resolver = this.resolver;
    this.resolver = null;
    this.dialogo.set(null);
    resolver?.(aceptado);
  }

  private abrir(dialogo: DialogoConfirmacion): Promise<boolean> {
    if (this.resolver) this.resolverDialogo(false);
    this.dialogo.set(dialogo);
    return new Promise(resolve => { this.resolver = resolve; });
  }
}
