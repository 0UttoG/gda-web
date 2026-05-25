import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { Component, inject, OnInit, afterNextRender, ChangeDetectorRef } from '@angular/core'; // Importamos afterNextRender y ChangeDetectorRef
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ClienteService } from '../../services/Cliente.service';
import { Cliente } from '../modelos/Cliente';

@Component({
  selector: 'app-clientes',
  standalone: true, // Aseguramos que se declare standalone formalmente
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    HttpClientModule,
    FormsModule
  ],
  templateUrl: './clientes.html',
  styleUrl: './clientes.css',
})
export class Clientes implements OnInit {
  private clienteService = inject(ClienteService);
  private cdr = inject(ChangeDetectorRef); // Inyectamos el detector manual de cambios

  listaClientes: Cliente[] = [];         // Datos crudos de la base de datos
  clientesFiltrados: Cliente[] = [];     // Datos filtrados por texto de búsqueda

  // --- NUEVAS VARIABLES DE CONTROL DE PAGINACIÓN ---
  paginaActual: number = 1;
  registrosPorPagina: number = 5; // Cambia este número si deseas ver más clientes por página
  cargando: boolean = true;       // Control del spinner visual

  errorMessage: string = '';
  successMessage: string = '';
  mostrandoFormulario: boolean = false;

  // Variables para controlar el flujo de edición
  editando: boolean = false;
  idClienteEnEdicion?: number;

  // Propiedad para el filtro de búsqueda
  textoBusqueda: string = '';

  // Objeto temporal enlazado al formulario
  nuevoCliente: Cliente = { nombre: '', dui: '', telefono: '', correo: '' };

  constructor() {
    // DESPERTADOR DE NAVEGACIÓN: Forzamos la carga de datos únicamente en el cliente real
    afterNextRender(() => {
      this.cargarClientes();
    });
  }

  ngOnInit(): void {
    // Dejamos el inicio del componente listo, la carga asíncrona la domina el constructor
  }

  cargarClientes(): void {
    this.cargando = true;
    this.cdr.detectChanges(); // Forzamos actualización visual del spinner

    this.clienteService.listarTodos().subscribe({
      next: (data: Cliente[]) => {
        this.listaClientes = data;
        this.filtrarClientes(); // Sincroniza la lista filtrada
        this.cargando = false;
        this.cdr.detectChanges(); // Fuerza a Angular a pintar las filas inmediatamente
      },
      error: (err: any) => {
        console.error('Error al cargar clientes:', err);
        this.errorMessage = 'No se pudo conectar con el servidor para listar los clientes.';
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  // MÉTODO PARA FILTRAR EN TIEMPO REAL
  filtrarClientes(): void {
    const busqueda = this.textoBusqueda.toLowerCase().trim();
    if (!busqueda) {
      this.clientesFiltrados = [...this.listaClientes];
    } else {
      this.clientesFiltrados = this.listaClientes.filter(cliente =>
        cliente.nombre.toLowerCase().includes(busqueda) ||
        cliente.dui.toLowerCase().includes(busqueda)
      );
    }
    // Cada vez que el usuario busque un cliente, regresamos automáticamente a la página 1
    this.paginaActual = 1;
  }

  // --- LÓGICA DE PAGINACIÓN COMBINADA PARA EL HTML ---
  // Segmenta la lista ya filtrada para devolver solo las 5 filas correspondientes
  get clientesPaginados(): any[] {
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    const fin = inicio + this.registrosPorPagina;
    return this.clientesFiltrados.slice(inicio, fin);
  }

  // Calcula el número de páginas totales existentes
  get totalPaginas(): number {
    return Math.ceil(this.clientesFiltrados.length / this.registrosPorPagina) || 1;
  }

  cambiarPagina(nuevaPagina: number): void {
    if (nuevaPagina >= 1 && nuevaPagina <= this.totalPaginas) {
      this.paginaActual = nuevaPagina;
      this.cdr.detectChanges(); // Renderizado inmediato al saltar de página
    }
  }

  // --- CONTROL DE ACCIONES OPTIMISTAS ---
  abrirFormulario(): void {
    this.editando = false;
    this.mostrandoFormulario = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.nuevoCliente = { nombre: '', dui: '', telefono: '', correo: '' };
  }

  prepararEdicion(cliente: Cliente): void {
    this.editando = true;
    this.idClienteEnEdicion = cliente.id;
    this.nuevoCliente = { ...cliente };
    this.mostrandoFormulario = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  cancelar(): void {
    this.mostrandoFormulario = false;
    this.editando = false;
  }

  guardarCliente(): void {
    this.errorMessage = '';
    this.successMessage = this.editando ? '¡Cliente actualizado con éxito!' : '¡Cliente registrado con éxito!';
    this.mostrandoFormulario = false;

    if (this.editando && this.idClienteEnEdicion) {
      // 1. Actualización local
      const index = this.listaClientes.findIndex(c => c.id === this.idClienteEnEdicion);
      if (index !== -1) {
        this.listaClientes[index] = { ...this.nuevoCliente, id: this.idClienteEnEdicion };
      }
      this.filtrarClientes();
      this.cdr.detectChanges(); // Pintar el cambio optimista del DTO en la tabla de inmediato

      // API backend
      this.clienteService.actualizarCliente(this.idClienteEnEdicion, this.nuevoCliente).subscribe();
    } else {
      // 2. Creación local con ID provisional
      const nuevoId = this.listaClientes.length > 0
        ? Math.max(...this.listaClientes.map(c => c.id || 0)) + 1
        : 1;

      const clienteClonado = { ...this.nuevoCliente, id: nuevoId };
      this.listaClientes.push(clienteClonado);
      this.filtrarClientes();
      this.cdr.detectChanges(); // Forzar el dibujado en el navegador

      this.clienteService.guardar(this.nuevoCliente).subscribe();
    }

    this.mostrarMensajeTemporal();
  }

  eliminar(id: number | undefined): void {
    if (!id) return;

    if (confirm('¿Está seguro de que desea eliminar este cliente definitivamente?')) {
      this.successMessage = '¡Cliente eliminado con éxito!';

      // Eliminación optimista en caliente
      this.listaClientes = this.listaClientes.filter(cliente => cliente.id !== id);
      this.filtrarClientes();
      this.cdr.detectChanges(); // Obliga a la fila a desaparecer sin parpadeos

      this.clienteService.eliminarCliente(id).subscribe();
      this.mostrarMensajeTemporal();
    }
  }

  private mostrarMensajeTemporal(): void {
    setTimeout(() => {
      this.successMessage = '';
      this.errorMessage = '';
      this.cdr.detectChanges(); // Limpieza del dom controlada
    }, 3000);
  }
}