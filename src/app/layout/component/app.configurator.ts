import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, PLATFORM_ID, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { $t, updatePreset, updateSurfacePalette } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import Lara from '@primeuix/themes/lara';
import Nora from '@primeuix/themes/nora';
import { PrimeNG } from 'primeng/config';
import { SelectButtonModule } from 'primeng/selectbutton';
import { LayoutService } from '@/app/layout/service/layout.service';

const presets = { Aura, Lara, Nora } as const;

declare type KeyOfType<T> = keyof T extends infer U ? U : never;

type SurfacesType = {
    name?: string;
    palette?: Record<string, string>;
};

@Component({
  selector: 'app-configurator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, SelectButtonModule],
  template: `
    <div class="flex flex-col gap-4">
      <div>
        <span class="text-sm text-muted-color font-semibold">Primary</span>
        <div class="pt-2 flex gap-2 flex-wrap justify-start">
          @for (primaryColor of primaryColors(); track primaryColor.name) {
            <button
              type="button"
              [title]="primaryColor.name ?? ''"
              (click)="updateColors($event, 'primary', primaryColor)"
              [class]="'cursor-pointer w-5 h-5 rounded-full flex shrink-0 items-center justify-center outline-offset-1 shadow' + (primaryColor.name === selectedPrimaryColor() ? ' outline outline-primary' : '')"
              [style]="{ 'background-color': primaryColor?.name === 'noir' ? 'var(--text-color)' : primaryColor?.palette?.['500'] }"
            ></button>
          }
        </div>
      </div>
      <div>
        <span class="text-sm text-muted-color font-semibold">Surface</span>
        <div class="pt-2 flex gap-2 flex-wrap justify-start">
          @for (surface of surfaces; track surface.name) {
            <button
              type="button"
              [title]="surface.name ?? ''"
              (click)="updateColors($event, 'surface', surface)"
              [class]="'cursor-pointer w-5 h-5 rounded-full flex shrink-0 items-center justify-center p-0 outline-offset-1' + ((selectedSurfaceColor() ? selectedSurfaceColor() === surface.name : layoutService.layoutConfig().darkTheme ? surface.name === 'zinc' : surface.name === 'slate') ? ' outline outline-primary' : '')"
              [style]="{ 'background-color': surface?.palette?.['500'] }"
            ></button>
          }
        </div>
      </div>
      <div class="flex flex-col gap-2">
        <span class="text-sm text-muted-color font-semibold">Presets</span>
        <p-selectbutton [options]="presetList" [ngModel]="selectedPreset()" (ngModelChange)="onPresetChange($event)"
                        [allowEmpty]="false" size="small" />
      </div>
      <div class="flex flex-col gap-2">
        <span class="text-sm text-muted-color font-semibold">Menu Mode</span>
        <p-selectbutton [ngModel]="menuMode()" (ngModelChange)="onMenuModeChange($event)" [options]="menuModeOptions"
                        [allowEmpty]="false" size="small" />
      </div>
    </div>
  `,
  standalone: true,
  host: {
    class: 'hidden absolute top-13 right-0 w-72 p-4 bg-surface-0 dark:bg-surface-900 border border-surface rounded-border origin-top shadow-[0px_3px_5px_rgba(0,0,0,0.02),0px_0px_2px_rgba(0,0,0,0.05),0px_1px_4px_rgba(0,0,0,0.08)]'
  }
})
export class AppConfigurator {
    router = inject(Router);
    config = inject(PrimeNG);
    layoutService = inject(LayoutService);
    platformId = inject(PLATFORM_ID);

    presetList = Object.keys(presets);

    menuModeOptions = [
        { label: 'Static', value: 'static' },
        { label: 'Overlay', value: 'overlay' }
    ];

    surfaces: SurfacesType[] = [
        { name: 'slate', palette: { 500: '#64748b' } },
        { name: 'gray', palette: { 500: '#6b7280' } },
        { name: 'zinc', palette: { 500: '#71717a' } },
        { name: 'neutral', palette: { 500: '#737373' } },
        { name: 'stone', palette: { 500: '#78716c' } },
    ];

    selectedPrimaryColor = computed(() => this.layoutService.layoutConfig().primary);
    selectedSurfaceColor = computed(() => this.layoutService.layoutConfig().surface);
    selectedPreset = computed(() => this.layoutService.layoutConfig().preset);
    menuMode = computed(() => this.layoutService.layoutConfig().menuMode);

    primaryColors = computed<SurfacesType[]>(() => {
        const presetPalette = (presets as any)[this.layoutService.layoutConfig().preset]?.primitive;
        const colors = ['emerald', 'green', 'lime', 'orange', 'amber', 'yellow', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'];
        const palettes: SurfacesType[] = [{ name: 'noir', palette: {} }];
        colors.forEach((color) => {
            palettes.push({ name: color, palette: presetPalette?.[color] ?? {} });
        });
        return palettes;
    });

    ngOnInit() {
        if (isPlatformBrowser(this.platformId)) {
            this.onPresetChange(this.layoutService.layoutConfig().preset);
        }
    }

    getPresetExt() {
        const color = this.primaryColors().find((c) => c.name === this.selectedPrimaryColor()) || {};
        const preset = this.layoutService.layoutConfig().preset;

        if ((color as any).name === 'noir') {
            return {
                semantic: {
                    primary: {
                        50: '{surface.50}', 100: '{surface.100}', 200: '{surface.200}',
                        300: '{surface.300}', 400: '{surface.400}', 500: '{surface.500}',
                        600: '{surface.600}', 700: '{surface.700}', 800: '{surface.800}',
                        900: '{surface.900}', 950: '{surface.950}'
                    },
                    colorScheme: {
                        light: { primary: { color: '{primary.950}', contrastColor: '#ffffff', hoverColor: '{primary.800}', activeColor: '{primary.700}' }, highlight: { background: '{primary.950}', focusBackground: '{primary.700}', color: '#ffffff', focusColor: '#ffffff' } },
                        dark: { primary: { color: '{primary.50}', contrastColor: '{primary.950}', hoverColor: '{primary.200}', activeColor: '{primary.300}' }, highlight: { background: '{primary.50}', focusBackground: '{primary.300}', color: '{primary.950}', focusColor: '{primary.950}' } }
                    }
                }
            };
        }

        const lightPrimary = preset === 'Nora'
            ? { color: '{primary.600}', contrastColor: '#ffffff', hoverColor: '{primary.700}', activeColor: '{primary.800}' }
            : { color: '{primary.500}', contrastColor: '#ffffff', hoverColor: '{primary.600}', activeColor: '{primary.700}' };

        return {
            semantic: {
                primary: (color as SurfacesType).palette,
                colorScheme: {
                    light: { primary: lightPrimary, highlight: { background: '{primary.50}', focusBackground: '{primary.100}', color: '{primary.700}', focusColor: '{primary.800}' } },
                    dark: { primary: { color: '{primary.400}', contrastColor: '{surface.900}', hoverColor: '{primary.300}', activeColor: '{primary.200}' }, highlight: { background: 'color-mix(in srgb, {primary.400}, transparent 84%)', focusBackground: 'color-mix(in srgb, {primary.400}, transparent 76%)', color: 'rgba(255,255,255,.87)', focusColor: 'rgba(255,255,255,.87)' } }
                }
            }
        };
    }

    updateColors(event: Event, type: string, color: SurfacesType) {
        if (type === 'primary') {
            this.layoutService.layoutConfig.update((state) => ({ ...state, primary: color.name! }));
        } else if (type === 'surface') {
            this.layoutService.layoutConfig.update((state) => ({ ...state, surface: color.name }));
        }
        this.applyTheme(type, color);
        event.stopPropagation();
    }

    applyTheme(type: string, color: SurfacesType) {
        if (type === 'primary') {
            updatePreset(this.getPresetExt());
        } else if (type === 'surface') {
            updateSurfacePalette(color.palette as any);
        }
    }

    onPresetChange(event: string) {
        this.layoutService.layoutConfig.update((state) => ({ ...state, preset: event }));
        const preset = (presets as any)[event];
        const surfacePalette = this.surfaces.find((s) => s.name === this.selectedSurfaceColor())?.palette;
        $t().preset(preset).preset(this.getPresetExt()).surfacePalette(surfacePalette as any).use({ useDefaultOptions: true });
    }

    onMenuModeChange(event: string) {
        this.layoutService.layoutConfig.update((prev) => ({ ...prev, menuMode: event }));
    }
}
