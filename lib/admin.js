import {
  hashToken,
  isValidEmail,
  normalizeEmail,
  SESSION_COOKIE_NAME,
} from "./auth.js";
import { getPostgresPool } from "./postgres.js";

export const ADMIN_PERMISSIONS = [
  "users.manage",
  "profiles.manage",
  "finance.manage",
];

export async function authorizePermissionToken(token, requiredPermissions) {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!isValidEmail(adminEmail)) {
    return {
      response: Response.json(
        { error: "A administração não está configurada." },
        { status: 503 },
      ),
    };
  }

  if (!token) {
    return {
      response: Response.json(
        { error: "É necessário entrar na conta." },
        { status: 401 },
      ),
    };
  }

  const result = await getPostgresPool().query(
    `SELECT app_users.id, app_users.email,
            COALESCE(app_access_profiles.permissions, ARRAY[]::TEXT[]) AS permissions
     FROM app_sessions
     JOIN app_users ON app_users.id = app_sessions.user_id
     LEFT JOIN app_access_profiles ON app_access_profiles.id = app_users.profile_id
     WHERE app_sessions.token_hash = $1
       AND app_sessions.expires_at > CURRENT_TIMESTAMP
       AND app_users.email_verified_at IS NOT NULL`,
    [hashToken(token)],
  );
  const user = result.rows[0];

  if (!user) {
    return {
      response: Response.json(
        { error: "A sessão expirou. Entre novamente." },
        { status: 401 },
      ),
    };
  }

  const isAdministrator =
    normalizeEmail(user.email) === normalizeEmail(adminEmail);
  const permissions = user.permissions ?? [];
  const hasPermission =
    isAdministrator ||
    requiredPermissions.some((permission) => permissions.includes(permission));

  if (!hasPermission) {
    return {
      response: Response.json(
        { error: "Você não tem permissão para acessar este recurso." },
        { status: 403 },
      ),
    };
  }

  return {
    user: { id: String(user.id), email: user.email },
    permissions,
    isAdministrator,
  };
}

export function authorizeAdminRequest(request, requiredPermissions) {
  return authorizePermissionToken(
    request.cookies.get(SESSION_COOKIE_NAME)?.value,
    requiredPermissions,
  );
}

export function isValidPermissions(permissions) {
  return (
    Array.isArray(permissions) &&
    permissions.every((permission) => ADMIN_PERMISSIONS.includes(permission)) &&
    new Set(permissions).size === permissions.length
  );
}

export function hasOnlyPermissions(permissions, allowedPermissions) {
  return permissions.every((permission) =>
    allowedPermissions.includes(permission),
  );
}

export function isValidDatabaseId(id) {
  return (
    typeof id === "string" &&
    /^[1-9]\d{0,18}$/.test(id) &&
    BigInt(id) <= 9223372036854775807n
  );
}
