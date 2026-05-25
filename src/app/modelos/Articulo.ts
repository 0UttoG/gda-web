export interface Articulo {
    id?: number;
    nombre: string;
    categoria: string;
    stockTotal: number;
    precioAlquiler: number; // En TypeScript usamos number para manejar el BigDecimal
    estadoFisico?: string;
}