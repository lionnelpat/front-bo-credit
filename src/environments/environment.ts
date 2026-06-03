const KEYCLOAK_URL  = 'http://localhost:9080';
const KEYCLOAK_REALM = 'cbao-apps';
const KEYCLOAK_BASE  = `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}`;

export const environment = {
  production: false,
  title: 'cbao',

  keycloak: {
    url:    KEYCLOAK_URL,
    realm:  KEYCLOAK_REALM,

    tokenEndpoint:    `${KEYCLOAK_BASE}/protocol/openid-connect/token`,
    logoutEndpoint:   `${KEYCLOAK_BASE}/protocol/openid-connect/logout`,
    userInfoEndpoint: `${KEYCLOAK_BASE}/protocol/openid-connect/userinfo`,
    adminEndpoint:    `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users`,

    clientId:     'cbao-rest',
    clientSecret: 'lNXjDIfvOuvuAbgfXJlYT33LxEZDrIDb',
    grantType:    'password',
  },

  apiBaseUrl: 'http://localhost:8080/ms-bo-credit/api/v1',
};
