/**
 * Clés préfixées "BOC_" (BackOffice Credit) pour isoler le namespace
 * de l'application dans localStorage et éviter toute collision.
 *
 * RÈGLE : ne jamais accéder à localStorage directement — passer par LocalStorageService.
 */
export enum StorageKey {
  ACCESS_TOKEN  = 'BOC_access_token',
  REFRESH_TOKEN = 'BOC_refresh_token',
  USER_INFO     = 'BOC_user_info',
  TOKEN_EXPIRY  = 'BOC_token_expiry',
}
