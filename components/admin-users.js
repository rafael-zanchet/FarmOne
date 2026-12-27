"use client";

import { useEffect, useState } from "react";
import AdminNavigation from "./admin-navigation.js";

function formatDate(value) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
  }).format(new Date(value));
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [message, setMessage] = useState("Carregando usuários...");
  const [busyUserId, setBusyUserId] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function loadUsers() {
      try {
        const [usersResponse, profilesResponse] = await Promise.all([
          fetch("/api/v1/admin/users"),
          fetch("/api/v1/admin/profiles"),
        ]);
        const usersResult = await usersResponse.json();
        const profilesResult = await profilesResponse.json();

        if (!usersResponse.ok || !profilesResponse.ok) {
          throw new Error(
            usersResult.error ||
              profilesResult.error ||
              "Não foi possível carregar os dados.",
          );
        }

        setUsers(usersResult.users);
        setProfiles(profilesResult.profiles);
        setMessage("");
      } catch (error) {
        setMessage(error.message || "Não foi possível conectar ao servidor.");
      }
    }

    loadUsers();
  }, []);

  async function updateProfile(userId, profileId) {
    setBusyUserId(userId);
    setMessage("");
    try {
      const response = await fetch(`/api/v1/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Não foi possível alterar o perfil.");
        return;
      }

      const profile = profiles.find((item) => item.id === profileId);
      setUsers((current) =>
        current.map((user) =>
          user.id === userId
            ? {
                ...user,
                profile_id: profileId,
                profile_name: profile?.name ?? user.profile_name,
              }
            : user,
        ),
      );
      setMessage("Perfil do usuário atualizado.");
    } catch {
      setMessage("Não foi possível conectar ao servidor.");
    } finally {
      setBusyUserId("");
    }
  }

  async function deleteUser(user) {
    if (!window.confirm(`Excluir a conta ${user.email}?`)) {
      return;
    }

    setBusyUserId(user.id);
    setMessage("");
    try {
      const response = await fetch(`/api/v1/admin/users/${user.id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Não foi possível excluir o usuário.");
        return;
      }

      setUsers((current) => current.filter((item) => item.id !== user.id));
      setMessage("Usuário excluído.");
    } catch {
      setMessage("Não foi possível conectar ao servidor.");
    } finally {
      setBusyUserId("");
    }
  }

  const filteredUsers = users.filter((user) =>
    user.email.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <main className="admin-main">
      <section className="admin-shell" aria-labelledby="admin-users-title">
        <AdminNavigation />
        <div className="admin-heading">
          <div>
            <p className="eyebrow">Administração</p>
            <h1 id="admin-users-title">Usuários</h1>
            <p className="admin-description">
              Consulte as contas e atribua um perfil de acesso.
            </p>
          </div>
          <label className="admin-search">
            <span>Buscar por email</span>
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="nome@exemplo.com"
              type="search"
              value={search}
            />
          </label>
        </div>
        {message && (
          <p className="admin-message" role="status" aria-live="polite">
            {message}
          </p>
        )}
        {users.length > 0 && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Usuário</th>
                  <th scope="col">Cadastro</th>
                  <th scope="col">Email</th>
                  <th scope="col">Perfil de acesso</th>
                  <th scope="col">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>{user.email}</td>
                    <td>
                      <time dateTime={user.created_at}>
                        {formatDate(user.created_at)}
                      </time>
                    </td>
                    <td>
                      {user.email_verified_at ? (
                        <span className="admin-badge">Confirmado</span>
                      ) : (
                        <span className="admin-badge admin-badge-muted">
                          Pendente
                        </span>
                      )}
                    </td>
                    <td>
                      <select
                        aria-label={`Perfil de ${user.email}`}
                        disabled={busyUserId === user.id}
                        onChange={(event) =>
                          updateProfile(user.id, event.target.value)
                        }
                        value={user.profile_id}
                      >
                        {profiles
                          .filter((profile) => profile.assignable)
                          .map((profile) => (
                            <option key={profile.id} value={profile.id}>
                              {profile.name}
                            </option>
                          ))}
                      </select>
                    </td>
                    <td>
                      <button
                        className="admin-danger-button"
                        disabled={busyUserId === user.id}
                        onClick={() => deleteUser(user)}
                        type="button"
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredUsers.length === 0 && (
              <p className="admin-empty">Nenhum usuário encontrado.</p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
