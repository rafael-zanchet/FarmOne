"use client";

import { useEffect, useState } from "react";
import AdminNavigation from "./admin-navigation.js";

const permissionOptions = [
  { value: "users.manage", label: "Administrar usuários" },
  { value: "profiles.manage", label: "Administrar perfis" },
];

export default function AdminProfiles() {
  const [profiles, setProfiles] = useState([]);
  const [canManageProfiles, setCanManageProfiles] = useState(false);
  const [message, setMessage] = useState("Carregando perfis...");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function fetchProfiles() {
    const response = await fetch("/api/v1/admin/profiles");
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Não foi possível carregar os perfis.");
    }
    return result;
  }

  useEffect(() => {
    fetchProfiles()
      .then((nextProfiles) => {
        setProfiles(nextProfiles.profiles);
        setCanManageProfiles(nextProfiles.canManageProfiles);
        setMessage("");
      })
      .catch((error) => {
        setMessage(error.message || "Não foi possível conectar ao servidor.");
      });
  }, []);

  async function saveProfile(event, profileId) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const profile = {
      name: formData.get("name"),
      description: formData.get("description"),
      permissions: formData.getAll("permissions"),
    };
    setIsSubmitting(true);
    setMessage("");

    try {
      const response = await fetch(
        profileId
          ? `/api/v1/admin/profiles/${profileId}`
          : "/api/v1/admin/profiles",
        {
          method: profileId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(profile),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Não foi possível salvar o perfil.");
        return;
      }

      if (!profileId) {
        form.reset();
      }
      setProfiles((await fetchProfiles()).profiles);
      setMessage(profileId ? "Perfil atualizado." : "Perfil criado.");
    } catch (error) {
      setMessage(error.message || "Não foi possível conectar ao servidor.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function deleteProfile(profile) {
    if (!window.confirm(`Excluir o perfil ${profile.name}?`)) {
      return;
    }

    setMessage("");
    try {
      const response = await fetch(`/api/v1/admin/profiles/${profile.id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Não foi possível excluir o perfil.");
        return;
      }

      setProfiles((current) =>
        current.filter((item) => item.id !== profile.id),
      );
      setMessage("Perfil excluído.");
    } catch {
      setMessage("Não foi possível conectar ao servidor.");
    }
  }

  return (
    <main className="admin-main">
      <section className="admin-shell" aria-labelledby="admin-profiles-title">
        <AdminNavigation />
        <div className="admin-heading">
          <div>
            <p className="eyebrow">Administração</p>
            <h1 id="admin-profiles-title">Perfis de acesso</h1>
            <p className="admin-description">
              Crie perfis e defina quais áreas cada um pode administrar.
            </p>
          </div>
        </div>
        {message && (
          <p className="admin-message" role="status" aria-live="polite">
            {message}
          </p>
        )}

        {canManageProfiles && (
          <section className="admin-panel" aria-labelledby="new-profile-title">
            <h2 id="new-profile-title">Novo perfil</h2>
            <form
              className="profile-form"
              onSubmit={(event) => saveProfile(event)}
            >
              <label>
                Nome
                <input autoComplete="off" maxLength={80} name="name" required />
              </label>
              <label>
                Descrição
                <input maxLength={250} name="description" />
              </label>
              <fieldset>
                <legend>Permissões</legend>
                {permissionOptions.map((permission) => (
                  <label className="permission-option" key={permission.value}>
                    <input
                      name="permissions"
                      type="checkbox"
                      value={permission.value}
                    />
                    {permission.label}
                  </label>
                ))}
              </fieldset>
              <button disabled={isSubmitting} type="submit">
                Criar perfil
              </button>
            </form>
          </section>
        )}

        <div className="profile-list">
          {profiles.map((profile) => (
            <article className="admin-panel" key={profile.id}>
              <div className="profile-card-heading">
                <div>
                  <h2>{profile.name}</h2>
                  <p>
                    {profile.user_count}{" "}
                    {profile.user_count === 1 ? "usuário" : "usuários"}
                  </p>
                </div>
                {profile.is_system && (
                  <span className="admin-badge">Padrão do sistema</span>
                )}
              </div>
              {profile.is_system ? (
                <p className="admin-description">{profile.description}</p>
              ) : !canManageProfiles ? (
                <div className="profile-permission-summary">
                  <p className="admin-description">{profile.description}</p>
                  <p>
                    {permissionOptions
                      .filter((permission) =>
                        profile.permissions.includes(permission.value),
                      )
                      .map((permission) => permission.label)
                      .join(", ") || "Sem permissões administrativas"}
                  </p>
                </div>
              ) : (
                <form
                  className="profile-form"
                  onSubmit={(event) => saveProfile(event, profile.id)}
                >
                  <label>
                    Nome
                    <input
                      defaultValue={profile.name}
                      maxLength={80}
                      name="name"
                      required
                    />
                  </label>
                  <label>
                    Descrição
                    <input
                      defaultValue={profile.description}
                      maxLength={250}
                      name="description"
                    />
                  </label>
                  <fieldset>
                    <legend>Permissões</legend>
                    {permissionOptions.map((permission) => (
                      <label
                        className="permission-option"
                        key={permission.value}
                      >
                        <input
                          defaultChecked={profile.permissions.includes(
                            permission.value,
                          )}
                          name="permissions"
                          type="checkbox"
                          value={permission.value}
                        />
                        {permission.label}
                      </label>
                    ))}
                  </fieldset>
                  <div className="profile-actions">
                    <button disabled={isSubmitting} type="submit">
                      Salvar alterações
                    </button>
                    <button
                      className="admin-danger-button"
                      onClick={() => deleteProfile(profile)}
                      type="button"
                    >
                      Excluir perfil
                    </button>
                  </div>
                </form>
              )}
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
