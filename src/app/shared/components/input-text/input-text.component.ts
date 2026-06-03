import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';

@Component({
  selector: 'app-input-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule, InputTextModule, ReactiveFormsModule],
  templateUrl: './input-text.component.html',
})
export class InputTextComponent {
  @Input({ required: true }) fieldId!: string;
  @Input({ required: true }) name!: FormControl;
  @Input() label: string = '';
  @Input() placeholder: string = '';
  @Input() isError: boolean = false;
  @Input() errorMessage: string = '';
  @Input() styles: Record<string, string> = {};
}
