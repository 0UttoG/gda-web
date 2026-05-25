import { Cliente } from './Cliente';
import { Usuario } from './Usuario'; // Asegúrate de tener este modelo creado
import { DetalleOrden } from './DetalleOrden'; // Lo crearemos más adelante si es necesario

export interface OrdenReserva {
    id?: number;
    cliente: Cliente;
    usuario: Usuario;
    fechaCreacion?: string | Date;
    fechaEntrega: string | Date;
    fechaDevolucion: string | Date;
    estadoOrden?: string;
    totalPagar?: number;
    detalles?: DetalleOrden[];
}