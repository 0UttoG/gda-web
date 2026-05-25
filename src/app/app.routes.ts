import { Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { Dashboard } from './dashboard/dashboard';
import { Inventario } from './inventario/inventario';
import { NuevaReserva } from './nueva-reserva/nueva-reserva';
import { Clientes } from './clientes/clientes';
import { IncidenciasComponent } from './Incidencias/Incidencias.component';

export const routes: Routes = [
    { path: '', component: LoginComponent },
    { path: 'dashboard', component: Dashboard },
    { path: 'inventario', component: Inventario },
    { path: 'nueva-reserva', component: NuevaReserva },
    { path: 'clientes', component: Clientes },
    { path: 'incidencias', component: IncidenciasComponent }
];