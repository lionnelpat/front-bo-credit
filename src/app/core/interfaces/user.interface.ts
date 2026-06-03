export interface UserInfo {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  codeBanque: string;
  codeMembre: string;
  roles: string[];
  isAdmin: boolean; // Propriété calculée pour faciliter les vérifications
}

export interface UserProfile {
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  countryCode: string;
  roles: string[];
}
