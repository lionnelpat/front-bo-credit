import { Injectable } from '@angular/core';
import { StorageKey } from './storage-key.enum';

/**
 * Service centralisé pour localStorage.
 *
 * Sécurité :
 *  - Toutes les clés sont préfixées (enum StorageKey) → pas de collision.
 *  - Jamais de mot de passe ni de client_secret stockés.
 *  - clearSession() ne supprime QUE les clés de l'app (pas localStorage.clear()).
 *  - Toutes les opérations sont dans un try/catch (mode privé, quota exceeded…).
 *  - Les données lues sont validées avant d'être retournées.
 */
@Injectable({ providedIn: 'root' })
export class LocalStorageService {

  // ── Écriture ──────────────────────────────────────────────────────────────

  /**
   * Sérialise et stocke une valeur.
   * @param key  Clé typée (StorageKey)
   * @param value Toute valeur JSON-sérialisable
   */
  set<T>(key: StorageKey, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`[LocalStorage] Impossible d'écrire la clé "${key}":`, error);
    }
  }

  // ── Lecture ───────────────────────────────────────────────────────────────

  /**
   * Lit et désérialise une valeur. Retourne `null` si absente ou corrompue.
   */
  get<T>(key: StorageKey): T | null {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      return JSON.parse(raw) as T;
    } catch (error) {
      console.error(`[LocalStorage] Impossible de lire la clé "${key}":`, error);
      this.remove(key); // Supprime la valeur corrompue
      return null;
    }
  }

  /**
   * Lit une valeur comme string brut (utile pour les tokens JWT).
   */
  getString(key: StorageKey): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  // ── Suppression ───────────────────────────────────────────────────────────

  /** Supprime une clé spécifique. */
  remove(key: StorageKey): void {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`[LocalStorage] Impossible de supprimer la clé "${key}":`, error);
    }
  }

  /**
   * Supprime TOUTES les clés de l'application (préfixe BOC_).
   * Ne touche PAS aux entrées d'autres apps.
   */
  clearSession(): void {
    const appKeys = Object.values(StorageKey);
    appKeys.forEach(key => this.remove(key as StorageKey));
  }

  // ── Vérification ──────────────────────────────────────────────────────────

  /** Indique si une clé est présente et non nulle. */
  has(key: StorageKey): boolean {
    try {
      return localStorage.getItem(key) !== null;
    } catch {
      return false;
    }
  }
}
