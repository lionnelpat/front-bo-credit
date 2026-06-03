import { provideHttpClient, withFetch } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withEnabledBlockingInitialNavigation, withInMemoryScrolling } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import { providePrimeNG } from 'primeng/config';
import { MessageService } from 'primeng/api';

import { routes } from './app.routes';

// ── Palette amber CBAO — fixée une fois pour toutes ──────────────────────────
const CbaoPreset = definePreset(Aura, {
  primitive: {
    amber: {
      50:  '#fffbeb',
      100: '#fef3c7',
      200: '#ffe69c',
      300: '#fcd34d',
      400: '#fbbf24',
      500: '#f59e0b',
      600: '#d97706',
      700: '#b45309',
      800: '#92400e',
      900: '#78350f',
      950: '#451a03',
    }
  },
  semantic: {
    primary: {
      50:  '{amber.50}',
      100: '{amber.100}',
      200: '{amber.200}',
      300: '{amber.300}',
      400: '{amber.400}',
      500: '{amber.500}',
      600: '{amber.600}',
      700: '{amber.700}',
      800: '{amber.800}',
      900: '{amber.900}',
      950: '{amber.950}',
    },
    colorScheme: {
      light: {
        primary: {
          color:         '{amber.500}',
          contrastColor: '#ffffff',
          hoverColor:    '{amber.600}',
          activeColor:   '{amber.700}',
        },
        highlight: {
          background:      '{amber.50}',
          focusBackground: '{amber.100}',
          color:           '{amber.700}',
          focusColor:      '{amber.800}',
        },
      },
    },
  },
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
      withEnabledBlockingInitialNavigation()
    ),
    provideHttpClient(withFetch()),
    provideAnimationsAsync(),
    providePrimeNG({
      theme: {
        preset: CbaoPreset,
        // Pas de darkModeSelector → mode clair uniquement
        options: { darkModeSelector: false }
      },
      ripple: true,
    }),
    MessageService,
  ],
};
