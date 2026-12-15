import { Routes } from '@angular/router';

export const routes: Routes = [
    { path: '', redirectTo: 'control', pathMatch: 'full' },
    {
        path: 'control',
        title: 'Control · Church Presentation',
        loadComponent: () => import('./features/control/control-page.component').then(m => m.ControlPageComponent),
    },
    {
        path: 'projector',
        title: 'Projector · Church Presentation',
        loadComponent: () => import('./features/projector/projector.component').then(m => m.ProjectorComponent),
    },
    // Old routes.
    { path: 'bible-bhajan', redirectTo: 'control', pathMatch: 'prefix' },
    { path: 'bhajan-slide-show', redirectTo: 'projector', pathMatch: 'full' },
    { path: '**', redirectTo: 'control' },
];
