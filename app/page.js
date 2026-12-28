import SiteNavigation from "../components/site-navigation.js";

export default function Home() {
  return (
    <main className="landing-main">
      <SiteNavigation />
      <section className="landing-content" aria-labelledby="landing-title">
        <h1 id="landing-title">Controle Agropecuario FarmOne</h1>
      </section>
    </main>
  );
}
