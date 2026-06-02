import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    selector: 'app-dashboard',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="grid grid-cols-12 gap-8">
            <div class="col-span-12">
                <div class="card">
                    <div class="font-semibold text-xl mb-4">Tableau de bord — BO Crédit</div>
                    <p>Bienvenue dans le Backoffice Crédit CBAO. Les widgets seront ajoutés ici.</p>
                </div>
            </div>
        </div>
    `
})
export class Dashboard {}
