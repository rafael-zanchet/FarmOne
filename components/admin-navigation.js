import Link from "next/link";

export default function AdminNavigation() {
  return (
    <header className="admin-header">
      <Link className="admin-brand" href="/conta">
        FarmZero
      </Link>
      <nav aria-label="Administração">
        <Link href="/admin/usuarios">Usuários</Link>
        <Link href="/admin/perfis">Perfis</Link>
        <Link href="/conta">Minha conta</Link>
      </nav>
    </header>
  );
}
