import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { Component, inject, OnInit, afterNextRender, ChangeDetectorRef } from '@angular/core'; // Importamos afterNextRender y ChangeDetectorRef
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ArticuloService } from '../../services/Articulo.service';
import { Articulo } from '../modelos/Articulo';

@Component({
  selector: 'app-inventario',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    HttpClientModule,
    FormsModule
  ],
  templateUrl: './inventario.html',
  styleUrl: './inventario.css',
})
export class Inventario implements OnInit {
  private articuloService = inject(ArticuloService);
  private cdr = inject(ChangeDetectorRef); // Inyectamos el detector manual de cambios

  // Arreglos de control para los datos
  listaArticulos: Articulo[] = [];       // Base de datos local completa
  articulosPaginados: Articulo[] = [];   // Segmento exacto que ve el HTML en su página

  // Alertas globales de la interfaz
  errorMessage: string = '';
  successMessage: string = '';
  cargando: boolean = true;              // Control del spinner visual integrado

  // Banderas de control de vistas
  mostrandoFormulario: boolean = false;
  editando: boolean = false;
  idArticuloEnEdicion?: number;

  // Propiedad para el buscador
  textoBusqueda: string = '';

  // Propiedades para el paginador
  paginaActual: number = 1;
  filasPorPagina: number = 8;
  totalPaginas: number = 1;

  // Objeto enlazado bidireccionalmente al formulario
  nuevoArticulo: Articulo = {
    nombre: '',
    categoria: '',
    stockTotal: 0,
    precioAlquiler: 0,
    estadoFisico: 'Bueno'
  };

  constructor() {
    // DESPERTADOR DE NAVEGACIÓN: Forzamos la carga únicamente en el cliente real al cambiar de pestaña
    afterNextRender(() => {
      this.cargarArticulos();
    });
  }

  ngOnInit(): void {
    // La carga asíncrona la domina el constructor de forma segura
  }

  cargarArticulos(): void {
    this.cargando = true;
    this.cdr.detectChanges(); // Forzamos actualización visual del spinner

    this.articuloService.listarTodos().subscribe({
      next: (data: Articulo[]) => {
        this.listaArticulos = data;
        this.filtrarArticulos(); // Procesa el buscador y renderiza la primera página
        this.cargando = false;
        this.cdr.detectChanges(); // Fuerza a Angular a pintar las filas inmediatamente en el navegador
      },
      error: (err: any) => {
        console.error('Error al cargar inventario:', err);
        this.errorMessage = 'No se pudo conectar con el servidor para listar el inventario.';
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  // LOGICA UNIFICADA: FILTRADO + PAGINACIÓN EN CALIENTE
  filtrarClientes(): void {
    // Este alias mantiene la coherencia si se dispara desde un input genérico
    this.filtrarArticulos();
  }

  filtrarArticulos(): void {
    const busqueda = this.textoBusqueda.toLowerCase().trim();
    let resultado: Articulo[] = [];

    // 1. Aplicar filtro del buscador
    if (!busqueda) {
      resultado = [...this.listaArticulos];
    } else {
      resultado = this.listaArticulos.filter(articulo =>
        articulo.nombre.toLowerCase().includes(busqueda) ||
        articulo.categoria.toLowerCase().includes(busqueda)
      );
    }

    // 2. Calcular las páginas dinámicamente según el resultado del filtro
    this.totalPaginas = Math.ceil(resultado.length / this.filasPorPagina) || 1;

    // Guardián: Evita quedar atrapado en una página inexistente tras borrar o buscar
    if (this.paginaActual > this.totalPaginas) {
      this.paginaActual = 1;
    }

    // 3. Cortar el arreglo para extraer los elementos de la página activa
    const inicio = (this.paginaActual - 1) * this.filasPorPagina;
    const fin = inicio + this.filasPorPagina;

    this.articulosPaginados = resultado.slice(inicio, fin);
    this.cdr.detectChanges(); // Sincronización forzada en el render de la tabla
  }

  // NAVEGACIÓN DEL PAGINADOR
  paginaAnterior(): void {
    if (this.paginaActual > 1) {
      this.paginaActual--;
      this.filtrarArticulos();
    }
  }

  paginaSiguiente(): void {
    if (this.paginaActual < this.totalPaginas) {
      this.paginaActual++;
      this.filtrarArticulos();
    }
  }

  // CONTROL DE FORMULARIO
  abrirFormulario(): void {
    this.editando = false;
    this.mostrandoFormulario = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.nuevoArticulo = { nombre: '', categoria: '', stockTotal: 0, precioAlquiler: 0, estadoFisico: 'Bueno' };
    this.cdr.detectChanges();
  }

  prepararEdicion(articulo: Articulo): void {
    this.editando = true;
    this.idArticuloEnEdicion = articulo.id;
    this.nuevoArticulo = { ...articulo };
    this.mostrandoFormulario = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.cdr.detectChanges();
  }

  cancelar(): void {
    this.mostrandoFormulario = false;
    this.editando = false;
    this.cdr.detectChanges();
  }

  // OPERACIONES OPTIMISTAS (AL INSTANTE)
  guardarArticulo(): void {
    this.errorMessage = '';
    this.successMessage = this.editando ? '¡Artículo actualizado con éxito!' : '¡Artículo registrado con éxito!';
    this.mostrandoFormulario = false;

    if (this.editando && this.idArticuloEnEdicion) {
      // 1. MODIFICACIÓN EN CALIENTE
      const index = this.listaArticulos.findIndex(a => a.id === this.idArticuloEnEdicion);
      if (index !== -1) {
        this.listaArticulos[index] = { ...this.nuevoArticulo, id: this.idArticuloEnEdicion };
      }
      this.filtrarArticulos();
      this.cdr.detectChanges();

      // API en segundo plano
      this.articuloService.actualizarArticulo(this.idArticuloEnEdicion, this.nuevoArticulo).subscribe();
    } else {
      // 2. CREACIÓN EN CALIENTE
      const nuevoId = this.listaArticulos.length > 0
        ? Math.max(...this.listaArticulos.map(a => a.id || 0)) + 1
        : 1;

      const articuloClonado = { ...this.nuevoArticulo, id: nuevoId };
      this.listaArticulos.push(articuloClonado);

      // Viajar a la última página para ver el nuevo artículo insertado al final
      this.paginaActual = Math.ceil(this.listaArticulos.length / this.filasPorPagina) || 1;
      this.filtrarArticulos();
      this.cdr.detectChanges();

      // API en segundo plano
      this.articuloService.guardar(this.nuevoArticulo).subscribe();
    }
    this.mostrarMensajeTemporal();
  }

  eliminar(id: number | undefined): void {
    if (!id) return;

    if (confirm('¿Está seguro de que desea eliminar este artículo del inventario definitivamente?')) {
      this.successMessage = '¡Artículo eliminado con éxito!';

      // 3. ELIMINACIÓN EN CALIENTE IMPECABLE
      this.listaArticulos = this.listaArticulos.filter(articulo => articulo.id !== id);
      this.filtrarArticulos();
      this.cdr.detectChanges();

      // API en segundo plano
      this.articuloService.eliminarArticulo(id).subscribe();
      this.mostrarMensajeTemporal();
    }
  }

  private mostrarMensajeTemporal(): void {
    setTimeout(() => {
      this.successMessage = '';
      this.errorMessage = '';
      this.cdr.detectChanges();
    }, 3000);
  }
}