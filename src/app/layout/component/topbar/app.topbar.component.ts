import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { UserMenuComponent } from '../user-menu/user-menu.component';
import { LayoutService } from '@/app/layout/service/layout.service';
import { NgIf } from '@angular/common';

@Component({
  selector: 'app-topbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [UserMenuComponent],
  templateUrl: 'app.topbar.component.html',
  styleUrl:    'app.topbar.component.scss',
})
export class AppTopbarComponent {
  readonly layoutService = inject(LayoutService);
}
