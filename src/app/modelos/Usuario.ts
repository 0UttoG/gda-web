export interface Usuario {
    id?: number;
    nombre: string;
    correo: string;
    contrasena?: string; // Opcional por si no se maneja en frontend siempre
    rol: string;
    estado?: string;
}