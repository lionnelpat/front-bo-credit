import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-empty',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  template: `
    <div class="card">
      <div class="font-semibold text-xl mb-4">Page vide</div>
      <p>Utilisez cette page comme point de départ pour votre contenu.</p>
    </div>`
})
export class Empty {}
