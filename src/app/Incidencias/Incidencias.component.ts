import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { Component, inject, OnInit, afterNextRender, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive, RouterModule } from '@angular/router';
import { IncidenciaService, IncidenciaRequest } from '../../services/Incidencia.service';
import { Incidencia } from '../modelos/Incidencia';

@Component({
  selector: 'app-Incidencias',
  standalone: true,
  imports: [
    CommonModule,
    HttpClientModule,
    FormsModule,
    RouterModule
  ],
  templateUrl: './Incidencias.component.html',
  styleUrls: ['./Incidencias.component.css']
})
export class IncidenciasComponent implements OnInit {

  private incidenciaService = inject(IncidenciaService);
  private cdr = inject(ChangeDetectorRef);

  listaIncidencias: Incidencia[] = [];
  incidenciasFiltradas: Incidencia[] = [];

  errorMessage: string = '';
  successMessage: string = '';
  cargando: boolean = true;
  mostrandoFormulario: boolean = false;
  editando: boolean = false;
  idIncidenciaEnEdicion?: number;

  textoBusqueda: string = '';

  nuevaIncidencia: IncidenciaRequest = {
    idOrden: 0,
    idArticulo: 0,
    tipoIncidencia: 'Daño Leve',
    descripcion: ''
  };

  constructor() {
    afterNextRender(() => {
      this.cargarIncidencias();
    });
  }

  ngOnInit(): void { }

  cargarIncidencias(): void {
    this.cargando = true;
    this.cdr.detectChanges();

    this.incidenciaService.listarTodas().subscribe({
      next: (data: Incidencia[]) => {
        this.listaIncidencias = data;
        this.filtrarIncidencias();
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('Error al cargar incidencias:', err);
        this.errorMessage = 'No se pudo conectar con el servidor para listar las incidencias.';
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  filtrarIncidencias(): void {
    const busqueda = this.textoBusqueda.toLowerCase().trim();
    if (!busqueda) {
      this.incidenciasFiltradas = [...this.listaIncidencias];
    } else {
      this.incidenciasFiltradas = this.listaIncidencias.filter(inc =>
        inc.articulo?.nombre?.toLowerCase().includes(busqueda) ||
        inc.tipoIncidencia?.toLowerCase().includes(busqueda) ||
        inc.orden?.id?.toString().includes(busqueda)
      );
    }
  }

  abrirFormulario(): void {
    this.editando = false;
    this.mostrandoFormulario = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.nuevaIncidencia = { idOrden: 0, idArticulo: 0, tipoIncidencia: 'Daño Leve', descripcion: '' };
    this.cdr.detectChanges();
  }

  prepararEdicion(incidencia: Incidencia): void {
    this.editando = true;
    this.idIncidenciaEnEdicion = incidencia.id;

    // El operador "|| 0" asegura un número fallback si el ID viene undefined de la base de datos
    this.nuevaIncidencia = {
      idOrden: incidencia.orden?.id || 0,
      idArticulo: incidencia.articulo?.id || 0,
      tipoIncidencia: incidencia.tipoIncidencia || 'Daño Leve',
      descripcion: incidencia.descripcion || ''
    };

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

  guardarIncidencia(): void {
    this.errorMessage = '';
    this.mostrandoFormulario = false;

    if (this.editando && this.idIncidenciaEnEdicion) {
      // 1. FLUJO DE ACTUALIZAR
      this.incidenciaService.actualizar(this.idIncidenciaEnEdicion, this.nuevaIncidencia).subscribe({
        next: (msg) => {
          this.successMessage = msg;
          this.cargarIncidencias(); // Recarga la tabla de forma segura
        },
        error: (err) => {
          console.error(err);
          this.errorMessage = 'Error al actualizar la incidencia.';
          this.cargando = false;
          this.cdr.detectChanges();
        }
      });
    } else { // <--- ¡AQUÍ FALTABA EL ELSE POR COMPLETO!
      // 2. FLUJO DE CREAR NUEVO
      this.incidenciaService.crear(this.nuevaIncidencia).subscribe({
        next: (msg) => {
          this.successMessage = msg;
          this.cargarIncidencias(); // Recarga la tabla de forma segura
        },
        error: (err) => {
          console.error(err);
          this.errorMessage = 'Error al registrar la incidencia. Verifica los IDs aportados.';
          this.cargando = false;
          this.cdr.detectChanges();
        }
      });
    }
    this.mostrarMensajeTemporal();
  }

  eliminar(id: number | undefined): void {
    if (!id) return;

    if (confirm('¿Está seguro de que desea eliminar esta incidencia definitivamente?')) {
      this.incidenciaService.eliminar(id).subscribe({
        next: (msg) => {
          this.successMessage = msg;
          this.cargarIncidencias();
        },
        error: (err) => {
          this.errorMessage = 'No se pudo eliminar la incidencia.';
          this.cdr.detectChanges();
        }
      });
      this.mostrarMensajeTemporal();
    }
  }

  getBadgeClass(tipo: string): string {
    if (!tipo) return 'bg-secondary';
    switch (tipo.toLowerCase()) {
      case 'extravío': return 'bg-danger';
      case 'daño total': return 'bg-danger';
      case 'daño leve': return 'bg-warning';
      default: return 'bg-secondary';
    }
  }

  private mostrarMensajeTemporal(): void {
    setTimeout(() => {
      this.successMessage = '';
      this.errorMessage = '';
      this.cdr.detectChanges();
    }, 4000);
  }
}

