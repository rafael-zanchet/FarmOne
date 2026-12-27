import {
  authorizeAdminRequest,
  hasOnlyPermissions,
  isValidPermissions,
} from "../../../../../lib/admin.js";
import { getPostgresPool } from "../../../../../lib/postgres.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseProfile(body) {
  if (
    !body ||
    typeof body !== "object" ||
    typeof body.name !== "string" ||
    !body.name.trim() ||
    body.name.trim().length > 80 ||
    typeof body.description !== "string" ||
    body.description.trim().length > 250 ||
    !isValidPermissions(body.permissions)
  ) {
    return null;
  }

  return {
    name: body.name.trim(),
    description: body.description.trim(),
    permissions: body.permissions,
  };
}

export async function GET(request) {
  try {
    const access = await authorizeAdminRequest(request, [
      "profiles.manage",
      "users.manage",
    ]);
    if (access.response) {
      return access.response;
    }

    const result = await getPostgresPool().query(
      `SELECT profiles.id, profiles.name, profiles.description,
              profiles.permissions, profiles.is_system,
              COUNT(app_users.id)::integer AS user_count
       FROM app_access_profiles AS profiles
       LEFT JOIN app_users ON app_users.profile_id = profiles.id
       GROUP BY profiles.id
       ORDER BY profiles.is_system DESC, LOWER(profiles.name)`,
    );

    return Response.json({
      profiles: result.rows.map((profile) => ({
        ...profile,
        id: String(profile.id),
        assignable:
          access.isAdministrator ||
          hasOnlyPermissions(profile.permissions, access.permissions),
      })),
      canManageProfiles:
        access.isAdministrator ||
        access.permissions.includes("profiles.manage"),
    });
  } catch (error) {
    console.error("Failed to retrieve access profiles:", error);
    return Response.json(
      { error: "Não foi possível carregar os perfis." },
      { status: 503 },
    );
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Envie um JSON válido." }, { status: 400 });
  }

  const profile = parseProfile(body);
  if (!profile) {
    return Response.json(
      {
        error:
          "Informe um nome, uma descrição de até 250 caracteres e permissões válidas.",
      },
      { status: 400 },
    );
  }

  try {
    const access = await authorizeAdminRequest(request, ["profiles.manage"]);
    if (access.response) {
      return access.response;
    }
    if (
      !access.isAdministrator &&
      !hasOnlyPermissions(profile.permissions, access.permissions)
    ) {
      return Response.json(
        { error: "Você não pode conceder permissões que não possui." },
        { status: 403 },
      );
    }

    const result = await getPostgresPool().query(
      `INSERT INTO app_access_profiles (name, description, permissions)
       VALUES ($1, $2, $3)
       RETURNING id, name, description, permissions, is_system`,
      [profile.name, profile.description, profile.permissions],
    );

    return Response.json(
      {
        profile: { ...result.rows[0], id: String(result.rows[0].id) },
      },
      { status: 201 },
    );
  } catch (error) {
    if (error.code === "23505") {
      return Response.json(
        { error: "Já existe um perfil com esse nome." },
        { status: 409 },
      );
    }
    console.error("Failed to create access profile:", error);
    return Response.json(
      { error: "Não foi possível criar o perfil." },
      { status: 503 },
    );
  }
}
