import {
  authorizeAdminRequest,
  hasOnlyPermissions,
  isValidDatabaseId,
  isValidPermissions,
} from "../../../../../../lib/admin.js";
import { getPostgresPool } from "../../../../../../lib/postgres.js";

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

export async function PATCH(request, context) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Envie um JSON válido." }, { status: 400 });
  }

  const profile = parseProfile(body);
  if (!profile) {
    return Response.json(
      { error: "Os dados do perfil são inválidos." },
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

    const { id } = await context.params;
    if (!isValidDatabaseId(id)) {
      return Response.json({ error: "Perfil inválido." }, { status: 400 });
    }

    const result = await getPostgresPool().query(
      `UPDATE app_access_profiles
       SET name = $2, description = $3, permissions = $4
       WHERE id = $1
         AND is_system = FALSE
         AND ($5::BOOLEAN OR permissions <@ $6::TEXT[])
       RETURNING id, name, description, permissions, is_system`,
      [
        id,
        profile.name,
        profile.description,
        profile.permissions,
        access.isAdministrator,
        access.permissions,
      ],
    );
    if (!result.rows[0]) {
      const existing = await getPostgresPool().query(
        `SELECT is_system, permissions
         FROM app_access_profiles
         WHERE id = $1`,
        [id],
      );
      const lacksPermission =
        existing.rows[0] &&
        !access.isAdministrator &&
        !hasOnlyPermissions(existing.rows[0].permissions, access.permissions);
      return Response.json(
        {
          error: existing.rows[0]
            ? existing.rows[0].is_system
              ? "O perfil padrão não pode ser alterado."
              : lacksPermission
                ? "Você não pode alterar um perfil com mais permissões."
                : "O perfil não pode ser alterado."
            : "Perfil não encontrado.",
        },
        {
          status: !existing.rows[0]
            ? 404
            : existing.rows[0].is_system
              ? 409
              : lacksPermission
                ? 403
                : 409,
        },
      );
    }

    return Response.json({
      profile: { ...result.rows[0], id: String(result.rows[0].id) },
    });
  } catch (error) {
    if (error.code === "23505") {
      return Response.json(
        { error: "Já existe um perfil com esse nome." },
        { status: 409 },
      );
    }
    console.error("Failed to update access profile:", error);
    return Response.json(
      { error: "Não foi possível atualizar o perfil." },
      { status: 503 },
    );
  }
}

export async function DELETE(request, context) {
  try {
    const access = await authorizeAdminRequest(request, ["profiles.manage"]);
    if (access.response) {
      return access.response;
    }

    const { id } = await context.params;
    if (!isValidDatabaseId(id)) {
      return Response.json({ error: "Perfil inválido." }, { status: 400 });
    }

    const result = await getPostgresPool().query(
      `DELETE FROM app_access_profiles
       WHERE id = $1
         AND is_system = FALSE
         AND NOT EXISTS (
           SELECT 1 FROM app_users WHERE app_users.profile_id = app_access_profiles.id
         )
       RETURNING id`,
      [id],
    );
    if (!result.rows[0]) {
      const existing = await getPostgresPool().query(
        `SELECT profiles.is_system
         FROM app_access_profiles AS profiles
         WHERE profiles.id = $1`,
        [id],
      );

      if (!existing.rows[0]) {
        return Response.json(
          { error: "Perfil não encontrado." },
          { status: 404 },
        );
      }
      return Response.json(
        {
          error: existing.rows[0].is_system
            ? "O perfil padrão não pode ser excluído."
            : "Reatribua os usuários antes de excluir este perfil.",
        },
        { status: 409 },
      );
    }

    return Response.json({ message: "Perfil excluído." });
  } catch (error) {
    if (error.code === "23503") {
      return Response.json(
        { error: "Reatribua os usuários antes de excluir este perfil." },
        { status: 409 },
      );
    }
    console.error("Failed to delete access profile:", error);
    return Response.json(
      { error: "Não foi possível excluir o perfil." },
      { status: 503 },
    );
  }
}
