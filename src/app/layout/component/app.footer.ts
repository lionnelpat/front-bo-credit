import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LayoutService } from '@/app/layout/service/layout.service';

@Component({
  selector: 'app-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  template: `
    <div class="layout-footer">
      <img [src]="logoSrc()" alt="Logo CBAO" height="20" class="mr-2"/>
      by
      <span class="font-medium ml-2">Crédit As a Service</span>
    </div>`
})
export class AppFooter {
  private readonly layoutService = inject(LayoutService);

  readonly logoSrc = computed(() =>
    `assets/layout/images/${this.layoutService.layoutConfig().darkTheme ? 'logo-dark' : 'logo-white'}.svg`
  );
}
