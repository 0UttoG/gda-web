import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class OrdenService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/ordenes';

  // POST: Crear la orden (recibe el OrdenRequest)
  crearOrden(payload: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, payload);
  }

  // Asegúrate de que la ruta concatene el ID y el Estado en la URL
  actualizarEstado(id: number, estado: string): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/${id}/estado/${estado}`, {});
  }

  // DELETE: Eliminar una orden por su ID
  eliminarOrden(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // GET: Obtener todas las órdenes guardadas
  obtenerTodas(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  // GET: Obtener una sola orden por su ID
  obtenerPorId(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }
}