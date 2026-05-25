import { Component, inject, OnInit, afterNextRender, ChangeDetectorRef } from '@angular/core'; // Importamos afterNextRender y ChangeDetectorRef
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { OrdenService } from '../../services/Orden.service';

@Component({
  selector: 'app-nueva-reserva',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './nueva-reserva.html',
  styleUrl: './nueva-reserva.css',
})
export class NuevaReserva implements OnInit {
  private http = inject(HttpClient);
  private ordenService = inject(OrdenService);
  private cdr = inject(ChangeDetectorRef); // Inyectamos el despertador de estados de Angular

  // Variables del Usuario (Empleado extraído de user_gda)
  usuarioLogueado: any = null;
  inicialesUsuario: string = '';

  // Variables del Cliente
  duiBusqueda: string = '';
  clienteSeleccionado: any = null;
  mostrarFormNuevoCliente: boolean = false;
  nuevoCliente = { nombre: '', telefono: '', correo: '' };

  // Variables de la Reserva (Mapean con tu OrdenReserva del Backend)
  fechaEntrega: string = '';
  fechaDevolucion: string = '';

  // Tablas y Filtros
  filtroDisponibles: string = '';
  filtroSeleccionados: string = '';

  articulosDisponibles: any[] = [];
  articulosSeleccionados: any[] = [];

  // --- NUEVAS VARIABLES PARA EL CONTROL DEL PAGINADO DE DISPONIBLES ---
  paginaActualDisponibles: number = 1;
  registrosPorPaginaDisponibles: number = 5; // Límite por vista requerido en tu tabla
  cargandoDisponibles: boolean = true;       // Control para el spinner visual

  // Controles de Totales
  totalPagar: number = 0;

  constructor() {
    // DESPERTADOR DE NAVEGACIÓN: Forzamos la carga del inventario de forma asíncrona solo en el navegador
    afterNextRender(() => {
      this.cargarArticulosDisponibles();
    });
  }

  ngOnInit(): void {
    this.cargarUsuarioLogueado();
    this.inicializarFechas();
    // !!! REMOVIMOS la carga directa de artículos de aquí para evitar choques con el renderizado inicial !!!
  }

  private cargarUsuarioLogueado(): void {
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
  }

  private inicializarFechas(): void {
    const hoy = new Date();
    this.fechaEntrega = hoy.toISOString().split('T')[0];

    const tresDiasDespues = new Date();
    tresDiasDespues.setDate(hoy.getDate() + 3);
    this.fechaDevolucion = tresDiasDespues.toISOString().split('T')[0];
  }

  // --- BÚSQUEDA DE CLIENTE ---
  buscarCliente(): void {
    if (!this.duiBusqueda) return;

    const duiLimpio = this.duiBusqueda.trim();

    this.http.get<any>(`http://localhost:8080/api/clientes/buscar?dui=${duiLimpio}`).subscribe({
      next: (cliente) => {
        console.log('Cliente extraído con éxito:', cliente);
        this.clienteSeleccionado = cliente;
        this.mostrarFormNuevoCliente = false;
        this.cdr.detectChanges(); // Redibujamos la alerta verde del cliente seleccionado al instante
      },
      error: (err) => {
        console.warn('El cliente no existe en la BD (Código 404). Abriendo formulario rápido.');
        this.clienteSeleccionado = null;
        this.mostrarFormNuevoCliente = true;
        this.cdr.detectChanges();
      }
    });
  }

  // --- CONTROL DE ARTÍCULOS CON RENDERIZADO SEGURO ---
  cargarArticulosDisponibles(): void {
    this.cargandoDisponibles = true;
    this.cdr.detectChanges(); // Fuerza visualización del spinner

    this.http.get<any[]>('http://localhost:8080/api/articulos').subscribe({
      next: (data) => {
        this.articulosDisponibles = data;
        this.cargandoDisponibles = false;
        this.cdr.detectChanges(); // Despierta el HTML y pinta los artículos sin congelarse
      },
      error: (err) => {
        console.error('Error cargando artículos', err);
        this.cargandoDisponibles = false;
        this.cdr.detectChanges();
      }
    });
  }

  // --- NUEVA LÓGICA DE FILTRADO Y PAGINACIÓN COMBINADA ---

  // 1. Procesa la búsqueda por texto
  get listadoDisponiblesFiltradoBase(): any[] {
    if (!this.filtroDisponibles.trim()) {
      return this.articulosDisponibles;
    }
    return this.articulosDisponibles.filter(a =>
      a.nombre?.toLowerCase().includes(this.filtroDisponibles.toLowerCase())
    );
  }

  // 2. Getter definitivo que usa tu HTML para segmentar de 5 en 5 elementos
  get articulosDisponiblesFiltrados(): any[] {
    const inicio = (this.paginaActualDisponibles - 1) * this.registrosPorPaginaDisponibles;
    const fin = inicio + this.registrosPorPaginaDisponibles;
    return this.listadoDisponiblesFiltradoBase.slice(inicio, fin);
  }

  // 3. Calcula cuántas páginas totales tiene la grilla en base a la búsqueda activa
  get totalPaginasDisponibles(): number {
    return Math.ceil(this.listadoDisponiblesFiltradoBase.length / this.registrosPorPaginaDisponibles) || 1;
  }

  // Cambia de página de forma controlada y segura
  cambiarPaginaDisponibles(nuevaPagina: number): void {
    if (nuevaPagina >= 1 && nuevaPagina <= this.totalPaginasDisponibles) {
      this.paginaActualDisponibles = nuevaPagina;
      this.cdr.detectChanges(); // Redibuja el trozo de la tabla
    }
  }

  // Reinicia a la página 1 cuando el operario escribe en el filtro de disponibles
  onFiltroDisponiblesChange(): void {
    this.paginaActualDisponibles = 1;
  }

  // --- SECCIÓN ARTÍCULOS A RENTAR (SE MANTIENE INTACTO) ---
  get articulosSeleccionadosFiltrados(): any[] {
    if (!this.filtroSeleccionados) return this.articulosSeleccionados;
    return this.articulosSeleccionados.filter(a =>
      a.articulo.nombre?.toLowerCase().includes(this.filtroSeleccionados.toLowerCase())
    );
  }

  agregarArticulo(articulo: any): void {
    const existe = this.articulosSeleccionados.find(a => a.articulo.id === articulo.id);
    if (!existe) {
      this.articulosSeleccionados.push({
        articulo: articulo,
        cantidad: 1,
        subtotal: articulo.precioAlquiler || 0
      });
      this.calcularTotal();
      this.cdr.detectChanges(); // Actualización inmediata de la tabla derecha
    }
  }

  quitarArticulo(index: number): void {
    this.articulosSeleccionados.splice(index, 1);
    this.calcularTotal();
    this.cdr.detectChanges();
  }

  actualizarSubtotal(item: any): void {
    if (item.cantidad < 1) item.cantidad = 1;
    item.subtotal = item.cantidad * (item.articulo.precioAlquiler || 0);
    this.calcularTotal();
    this.cdr.detectChanges();
  }

  calcularTotal(): void {
    this.totalPagar = this.articulosSeleccionados.reduce((acc, item) => acc + item.subtotal, 0);
  }

  // --- PERSISTENCIA FINAL AL BACKEND ---
  confirmarReserva(): void {
    if (!this.clienteSeleccionado && !this.mostrarFormNuevoCliente) {
      alert('Por favor, busca un cliente por DUI o completa sus datos primero.');
      return;
    }
    if (this.articulosSeleccionados.length === 0) {
      alert('Debes agregar al menos un artículo a la lista para procesar la orden.');
      return;
    }

    const idClienteFinal = this.clienteSeleccionado ? this.clienteSeleccionado.id : null;

    if (!idClienteFinal) {
      alert('Error: Para guardar la orden con este servicio, el cliente ya debe existir en la base de datos (usa el botón buscar).');
      return;
    }

    const payload = {
      idCliente: idClienteFinal,
      idUsuario: this.usuarioLogueado?.id,
      fechaEntrega: this.fechaEntrega,
      fechaDevolucion: this.fechaDevolucion,
      detalles: this.articulosSeleccionados.map(item => ({
        idArticulo: item.articulo.id,
        cantidad: item.cantidad
      }))
    };

    console.log('Enviando OrdenRequest 100% compatible:', JSON.stringify(payload, null, 2));

    this.ordenService.crearOrden(payload).subscribe({
      next: (respuesta) => {
        console.log('Respuesta exitosa del servidor:', respuesta);
        alert('¡La orden de reserva ha sido guardada con éxito en el sistema!');
        this.limpiarFormulario();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error devuelto por la API:', err);
        if (err.error && err.error.message) {
          alert(`Error en la reserva: ${err.error.message}`);
        } else if (err.error && typeof err.error === 'string') {
          alert(`Error: ${err.error}`);
        } else {
          alert('Hubo un error al intentar guardar la orden. Revisa el stock disponible para las fechas seleccionadas.');
        }
      }
    });
  }

  limpiarFormulario(): void {
    this.clienteSeleccionado = null;
    this.mostrarFormNuevoCliente = false;
    this.nuevoCliente = { nombre: '', telefono: '', correo: '' };
    this.articulosSeleccionados = [];
    this.totalPagar = 0;
    this.filtroDisponibles = '';
    this.filtroSeleccionados = '';
    this.duiBusqueda = '';
    this.paginaActualDisponibles = 1; // Reseteamos el índice de páginas
  }
}