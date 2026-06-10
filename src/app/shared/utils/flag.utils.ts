/**
 * Convertit un code ISO 3166-1 alpha-2 en emoji drapeau.
 * Fonctionne sur tous les navigateurs modernes.
 * Ex: 'SN' → '🇸🇳', 'BF' → '🇧🇫'
 */
export function getFlagEmoji(countryCode: string): string {
  if (!countryCode || countryCode.length !== 2) return '🏳';
  const codePoints = [...countryCode.toUpperCase()].map(
    (char) => 0x1f1e6 - 65 + char.charCodeAt(0)
  );
  return String.fromCodePoint(...codePoints);
}
