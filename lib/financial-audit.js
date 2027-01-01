import { getPostgresPool } from "./postgres.js";

export async function withFinancialAudit(user, operation, mutate) {
  const client = await getPostgresPool().connect();

  try {
    await client.query("BEGIN");
    const change = await mutate(client);
    if (!change) {
      await client.query("COMMIT");
      return null;
    }
    await client.query(
      `INSERT INTO financial_audit_log
        (user_id, user_email, action, entity_type, entity_id, old_values, new_values)
       VALUES ($1, $2, $3, $4, $5, $6::JSONB, $7::JSONB)`,
      [
        user.id,
        user.email,
        operation.action,
        operation.entityType,
        String(change.id),
        change.oldValues ? JSON.stringify(change.oldValues) : null,
        change.newValues ? JSON.stringify(change.newValues) : null,
      ],
    );
    await client.query("COMMIT");
    return change.result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
