import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Incidencia } from '../app/modelos/Incidencia';

export interface IncidenciaRequest {
  idOrden: number;
  idArticulo: number;
  tipoIncidencia: string;
  descripcion: string;
}

@Injectable({
  providedIn: 'root'
})
export class IncidenciaService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/incidencias';

  // Forzamos a que espere el arreglo estructurado o que maneje el mapeo de texto si el backend envía texto plano
  listarTodas(): Observable<Incidencia[]> {
    return this.http.get<Incidencia[]>(this.apiUrl);
  }

  obtenerPorId(id: number): Observable<Incidencia> {
    return this.http.get<Incidencia>(`${this.apiUrl}/${id}`);
  }

  crear(request: IncidenciaRequest): Observable<string> {
    return this.http.post(this.apiUrl, request, { responseType: 'text' });
  }

  actualizar(id: number, request: IncidenciaRequest): Observable<string> {
    return this.http.put(`${this.apiUrl}/${id}`, request, { responseType: 'text' });
  }

  eliminar(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }
}