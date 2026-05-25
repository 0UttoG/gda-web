import { Articulo } from './Articulo';

export interface Incidencia {
    id?: number;
    orden: {
        id: number;
    };
    articulo: Articulo;
    tipoIncidencia: string;
    descripcion: string;
    fechaReporte?: string;
}