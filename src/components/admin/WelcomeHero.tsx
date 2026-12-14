import "./welcome-hero.css";

/* Wide banner at the top of the admin dashboard: faded project photo, red eyebrow, greeting.
   Styling is in ./welcome-hero.css. To swap the photo, replace /public/brand/admin/hero-bg.webp. */
export default function WelcomeHero({ name }: { name: string }) {
  return (
    <section className="welcome-hero" aria-labelledby="welcome-title">
      <div className="welcome-hero__bg" aria-hidden="true" />
      <div className="welcome-hero__body">
        <p className="welcome-hero__eyebrow">Administration</p>
        <h1 id="welcome-title" className="welcome-hero__title">Welcome, {name}</h1>
        <p className="welcome-hero__sub">Monitor platform health, activity trends, and user operations.</p>
      </div>
    </section>
  );
}
