import { Articulo } from './Articulo';

export interface DetalleOrden {
    id?: number;
    articulo: Articulo;
    cantidad: number;
    subtotal: number;
}