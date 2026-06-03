import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { PasswordModule } from 'primeng/password';

@Component({
  selector: 'app-input-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule, PasswordModule, ReactiveFormsModule],
  templateUrl: './input-password.component.html',
  styleUrl: './input-password.component.scss'
})
export class InputPasswordComponent {
  @Input({ required: true }) fieldId!: string;
  @Input({ required: true }) name!: FormControl;
  @Input() label: string = '';
  @Input() placeholder: string = '';
  @Input() feedback: boolean = false;
  @Input() isError: boolean = false;
  @Input() errorMessage: string = '';
}
