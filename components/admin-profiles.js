"use client";

import { useEffect, useState } from "react";
import AdminNavigation from "./admin-navigation.js";

const permissionOptions = [
  {
    value: "users.manage",
    label: "Administrar usuários",
    description: "Consultar contas, alterar perfis e excluir usuários.",
  },
  {
    value: "profiles.manage",
    label: "Administrar perfis",
    description: "Criar, editar e excluir perfis de acesso.",
  },
  {
    value: "finance.manage",
    label: "Acessar controle financeiro",
    description: "Consultar e gerenciar receitas e despesas.",
  },
];

export default function AdminProfiles() {
  const [profiles, setProfiles] = useState([]);
  const [canManageProfiles, setCanManageProfiles] = useState(false);
  const [message, setMessage] = useState("Carregando perfis...");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const totalUsers = profiles.reduce(
    (total, profile) => total + profile.user_count,
    0,
  );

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
    setIsSubmitting(true);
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
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="admin-main">
      <section className="admin-shell" aria-labelledby="admin-profiles-title">
        <AdminNavigation />
        <div className="admin-heading">
          <div>
            <p className="eyebrow">Administração</p>
            <h1 id="admin-profiles-title">Perfis e permissões</h1>
            <p className="admin-description">
              Defina o que cada perfil pode acessar. As permissões são aplicadas
              automaticamente às contas vinculadas.
            </p>
          </div>
        </div>
        {message && (
          <p className="admin-message" role="status" aria-live="polite">
            {message}
          </p>
        )}

        <section
          className="permission-overview"
          aria-labelledby="permission-overview-title"
        >
          <div className="admin-panel">
            <div className="profile-card-heading">
              <div>
                <h2 id="permission-overview-title">Permissões disponíveis</h2>
                <p className="admin-description">
                  Combine estas permissões para criar cada perfil.
                </p>
              </div>
              <div className="admin-summary" aria-label="Resumo dos perfis">
                <div>
                  <strong>{profiles.length}</strong>
                  <span>perfis</span>
                </div>
                <div>
                  <strong>{totalUsers}</strong>
                  <span>contas vinculadas</span>
                </div>
              </div>
            </div>
            <div className="permission-catalog">
              {permissionOptions.map((permission) => (
                <article className="permission-card" key={permission.value}>
                  <span className="permission-card-icon" aria-hidden="true">
                    {permission.value === "users.manage" ? "U" : "P"}
                  </span>
                  <div>
                    <h3>{permission.label}</h3>
                    <p>{permission.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {canManageProfiles && (
          <section
            className="admin-panel profile-create-panel"
            aria-labelledby="new-profile-title"
          >
            <div className="profile-section-heading">
              <div>
                <p className="eyebrow">Acesso personalizado</p>
                <h2 id="new-profile-title">Criar perfil</h2>
              </div>
              <p className="admin-description">
                Escolha um nome e marque somente as permissões necessárias.
              </p>
            </div>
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
                    <span>
                      <strong>{permission.label}</strong>
                      <small>{permission.description}</small>
                    </span>
                  </label>
                ))}
              </fieldset>
              <button disabled={isSubmitting} type="submit">
                {isSubmitting ? "Salvando..." : "Criar perfil"}
              </button>
            </form>
          </section>
        )}

        <div className="profile-list-heading">
          <div>
            <h2>Perfis configurados</h2>
            <p className="admin-description">
              Veja as permissões de cada perfil e quantas contas o utilizam.
            </p>
          </div>
        </div>
        <div className="profile-list">
          {profiles.map((profile) => (
            <article className="admin-panel" key={profile.id}>
              <div className="profile-card-heading">
                <div>
                  <h2>{profile.name}</h2>
                  <p className="profile-user-count">
                    <strong>{profile.user_count}</strong>{" "}
                    {profile.user_count === 1
                      ? "conta vinculada"
                      : "contas vinculadas"}
                  </p>
                </div>
                {profile.is_system && (
                  <span className="admin-badge">Padrão do sistema</span>
                )}
              </div>
              {profile.is_system ||
              !canManageProfiles ||
              !profile.assignable ? (
                <div className="profile-permission-summary">
                  <p className="admin-description">{profile.description}</p>
                  <ul className="profile-permission-list">
                    {permissionOptions
                      .filter((permission) =>
                        profile.permissions.includes(permission.value),
                      )
                      .map((permission) => (
                        <li key={permission.value}>{permission.label}</li>
                      ))}
                    {profile.permissions.length === 0 && (
                      <li className="permission-none">
                        Sem permissões administrativas
                      </li>
                    )}
                  </ul>
                  {canManageProfiles && !profile.is_system && (
                    <p className="permission-notice">
                      Este perfil inclui permissões que você não possui e não
                      pode ser editado por você.
                    </p>
                  )}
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
                        <span>
                          <strong>{permission.label}</strong>
                          <small>{permission.description}</small>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  <div className="profile-actions">
                    <button disabled={isSubmitting} type="submit">
                      {isSubmitting ? "Salvando..." : "Salvar alterações"}
                    </button>
                    <button
                      className="admin-danger-button"
                      onClick={() => deleteProfile(profile)}
                      disabled={isSubmitting}
                      type="button"
                    >
                      Excluir perfil
                    </button>
                  </div>
                </form>
              )}
            </article>
          ))}
          {profiles.length === 0 && !message && (
            <p className="admin-empty">
              Nenhum perfil de acesso foi encontrado.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
