import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, afterNextRender, ChangeDetectorRef } from '@angular/core'; // 1. Importamos afterNextRender y ChangeDetectorRef
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { OrdenService } from '../../services/Orden.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private ordenService = inject(OrdenService);
  private cdr = inject(ChangeDetectorRef); // 2. Inyectamos el detector de cambios

  // Variables de Usuario
  usuarioLogueado: any = null;
  inicialesUsuario: string = '';

  // Variables de Datos de Órdenes
  listaOrdenes: any[] = [];
  cargando: boolean = true;

  // --- VARIABLES DE FILTRO Y PAGINACIÓN ---
  filtroCliente: string = '';
  paginaActual: number = 1;
  registrosPorPagina: number = 5;

  constructor() {
    // 3. LA CLAVE MÁGICA: Le decimos a Angular que ejecute la carga SOLO en el navegador del usuario
    afterNextRender(() => {
      this.listarOrdenes();
    });
  }

  ngOnInit(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      const datos = localStorage.getItem('user_gda');
      if (datos) {
        this.usuarioLogueado = JSON.parse(datos);
        if (this.usuarioLogueado.nombre) {
          this.inicialesUsuario = this.usuarioLogueado.nombre
            .split(' ').map((n: string) => n[0]).join('').toUpperCase().substring(0, 2);
        }
      }
    }
    // !!! REMOVIMOS this.listarOrdenes() de aquí para que no choque con el renderizado inicial !!!
  }

  listarOrdenes(): void {
    this.cargando = true;
    this.cdr.detectChanges(); // Forzamos a que muestre el spinner inicialmente de forma segura

    this.ordenService.obtenerTodas().subscribe({
      next: (data) => {
        console.log('Órdenes cargadas con éxito:', data);
        this.listaOrdenes = data;
        this.cargando = false;

        // 4. Forzamos a Angular a redibujar el HTML inmediatamente al cambiar de ruta
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al recuperar órdenes:', err);
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  // --- LÓGICA FILTRADO Y PAGINACIÓN COMBINADA ---
  get ordenesFiltradas(): any[] {
    if (!this.filtroCliente.trim()) {
      return this.listaOrdenes;
    }
    return this.listaOrdenes.filter(orden =>
      orden.clienteNombre?.toLowerCase().includes(this.filtroCliente.toLowerCase())
    );
  }

  get ordenesPaginadas(): any[] {
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    const fin = inicio + this.registrosPorPagina;
    return this.ordenesFiltradas.slice(inicio, fin);
  }

  get totalPaginas(): number {
    return Math.ceil(this.ordenesFiltradas.length / this.registrosPorPagina) || 1;
  }

  cambiarPagina(nuevaPagina: number): void {
    if (nuevaPagina >= 1 && nuevaPagina <= this.totalPaginas) {
      this.paginaActual = nuevaPagina;
    }
  }

  onFiltroChange(): void {
    this.paginaActual = 1;
  }

  // --- CONTROL DE ACCIONES ---
  actualizarEstado(id: number, nuevoEstado: string): void {
    if (confirm(`¿Deseas cambiar el estado de la orden #${id} a "${nuevoEstado}"?`)) {
      this.ordenService.actualizarEstado(id, nuevoEstado).subscribe({
        next: () => {
          alert('El estado de la orden se actualizó correctamente.');
          this.listarOrdenes();
        },
        error: (err) => console.error('Error al cambiar el estado:', err)
      });
    }
  }

  getBadgeClass(estado: string): string {
    if (!estado) return 'bg-secondary';
    switch (estado.toLowerCase()) {
      case 'confirmada': return 'bg-success';
      case 'borrador': return 'bg-warning';
      case 'cancelada': return 'bg-danger';
      case 'finalizada': return 'bg-primary';
      default: return 'bg-secondary';
    }
  }

  // --- CONTADORES DINÁMICOS ---
  get totalBorradores(): number {
    return this.listaOrdenes.filter(orden => orden.estado?.toLowerCase() === 'borrador').length;
  }

  get totalConfirmadas(): number {
    return this.listaOrdenes.filter(orden => orden.estado?.toLowerCase() === 'confirmada').length;
  }

  get totalCanceladas(): number {
    return this.listaOrdenes.filter(orden => orden.estado?.toLowerCase() === 'cancelada').length;
  }
}