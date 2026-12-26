export default function Home() {
  return (
    <main>
      <section className="construction" aria-labelledby="page-title">
        <p className="eyebrow">Projeto em construção</p>
        <h1 id="page-title">Controle Agropecuario FarmZero</h1>
        <p className="message">Tudo que você precisa saber da sua fazenda.</p>
        <p className="status">Em Construção</p>
        <nav className="home-actions" aria-label="Conta">
          <a className="button-link" href="/cadastro">
            Criar conta
          </a>
          <a className="text-link" href="/entrar">
            Entrar
          </a>
        </nav>
      </section>
    </main>
  );
}
