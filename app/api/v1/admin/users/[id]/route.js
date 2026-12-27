import {
  authorizeAdminRequest,
  hasOnlyPermissions,
  isValidDatabaseId,
} from "../../../../../../lib/admin.js";
import { getPostgresPool } from "../../../../../../lib/postgres.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request, context) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Envie um JSON válido." }, { status: 400 });
  }

  if (
    !body ||
    typeof body !== "object" ||
    typeof body.profileId !== "string" ||
    !isValidDatabaseId(body.profileId)
  ) {
    return Response.json(
      { error: "Selecione um perfil válido." },
      { status: 400 },
    );
  }

  try {
    const access = await authorizeAdminRequest(request, ["users.manage"]);
    if (access.response) {
      return access.response;
    }

    const { id } = await context.params;
    if (!isValidDatabaseId(id)) {
      return Response.json({ error: "Usuário inválido." }, { status: 400 });
    }

    const pool = getPostgresPool();
    const result = await pool.query(
      `UPDATE app_users AS target
       SET profile_id = desired_profile.id
       FROM app_access_profiles AS current_profile,
            app_access_profiles AS desired_profile
       WHERE target.id = $1
         AND current_profile.id = target.profile_id
         AND desired_profile.id = $2
         AND (
           $3::BOOLEAN OR (
             target.id <> $4
             AND current_profile.permissions <@ $5::TEXT[]
             AND desired_profile.permissions <@ $5::TEXT[]
           )
         )
       RETURNING target.id, target.profile_id`,
      [
        id,
        body.profileId,
        access.isAdministrator,
        access.user.id,
        access.permissions,
      ],
    );

    if (!result.rows[0]) {
      if (!access.isAdministrator && access.user.id === id) {
        return Response.json(
          { error: "Não é possível alterar seu próprio perfil." },
          { status: 409 },
        );
      }

      const target = await pool.query(
        "SELECT id FROM app_users WHERE id = $1",
        [id],
      );
      if (!target.rows[0]) {
        return Response.json(
          { error: "Usuário não encontrado." },
          { status: 404 },
        );
      }
      const profile = await pool.query(
        "SELECT id FROM app_access_profiles WHERE id = $1",
        [body.profileId],
      );
      if (!profile.rows[0]) {
        return Response.json(
          { error: "O perfil selecionado não existe." },
          { status: 400 },
        );
      }

      return Response.json(
        { error: "Você não pode conceder permissões que não possui." },
        { status: 403 },
      );
    }

    return Response.json({
      user: {
        id: String(result.rows[0].id),
        profileId: String(result.rows[0].profile_id),
      },
    });
  } catch (error) {
    if (error.code === "23503") {
      return Response.json(
        { error: "O perfil selecionado não existe." },
        { status: 400 },
      );
    }
    console.error("Failed to update user profile:", error);
    return Response.json(
      { error: "Não foi possível atualizar o usuário." },
      { status: 503 },
    );
  }
}

export async function DELETE(request, context) {
  try {
    const access = await authorizeAdminRequest(request, ["users.manage"]);
    if (access.response) {
      return access.response;
    }

    const { id } = await context.params;
    if (!isValidDatabaseId(id)) {
      return Response.json({ error: "Usuário inválido." }, { status: 400 });
    }
    if (access.user.id === id) {
      return Response.json(
        { error: "Não é possível excluir sua própria conta." },
        { status: 409 },
      );
    }

    const pool = getPostgresPool();
    const result = await pool.query(
      `DELETE FROM app_users AS target
       USING app_access_profiles AS profile
       WHERE target.id = $1
         AND profile.id = target.profile_id
         AND LOWER(target.email) <> LOWER($2)
         AND (
           $3::BOOLEAN OR profile.permissions <@ $4::TEXT[]
         )
       RETURNING target.id`,
      [id, process.env.ADMIN_EMAIL, access.isAdministrator, access.permissions],
    );
    if (!result.rows[0]) {
      const target = await pool.query(
        `SELECT app_users.email, app_access_profiles.permissions
         FROM app_users
         JOIN app_access_profiles ON app_access_profiles.id = app_users.profile_id
         WHERE app_users.id = $1`,
        [id],
      );
      if (!target.rows[0]) {
        return Response.json(
          { error: "Usuário não encontrado." },
          { status: 404 },
        );
      }
      if (
        target.rows[0].email.toLowerCase() ===
        process.env.ADMIN_EMAIL.toLowerCase()
      ) {
        return Response.json(
          {
            error: "A conta principal de administração não pode ser excluída.",
          },
          { status: 409 },
        );
      }
      if (
        !access.isAdministrator &&
        !hasOnlyPermissions(target.rows[0].permissions, access.permissions)
      ) {
        return Response.json(
          { error: "Você não pode excluir um usuário com mais permissões." },
          { status: 403 },
        );
      }
      return Response.json(
        { error: "Não foi possível excluir este usuário." },
        { status: 404 },
      );
    }

    return Response.json({ message: "Usuário excluído." });
  } catch (error) {
    console.error("Failed to delete user:", error);
    return Response.json(
      { error: "Não foi possível excluir o usuário." },
      { status: 503 },
    );
  }
}
