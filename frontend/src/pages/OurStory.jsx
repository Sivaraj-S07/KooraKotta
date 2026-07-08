import React from "react";

const VALUES = [
  {
    title: "Genuine Hospitality",
    text: "We treat every guest like family — attentive without being intrusive, warm without being staged.",
  },
  {
    title: "Rooted in Nature",
    text: "From timber cottages to garden pathways, every detail is chosen to help you slow down and unwind outdoors.",
  },
  {
    title: "Effortless Experience",
    text: "No unnecessary steps — from browsing to booking to check-in, everything is designed to be simple.",
  },
  {
    title: "Village & Craft",
    text: "We support local artisans and growers, bringing the character of KooraKotta's countryside into every stay.",
  },
];

export default function OurStory() {
  return (
    <>
      <section
        className="page-banner"
        style={{
          backgroundImage:
            "url(https://images.unsplash.com/photo-1758637689126-2598f5b17ceb?auto=format&fit=crop&w=1800&q=80)",
        }}
      >
        <div className="page-banner-overlay" />
        <div className="container page-banner-content">
          <span className="hero-eyebrow">Our Story</span>
          <h1>Built on Nature. Guided by Detail.</h1>
        </div>
      </section>

      <section className="story-section">
        <div className="container intro-grid reverse">
          <div className="intro-copy">
            <span className="eyebrow">How It Began</span>
            <h2>An Eco Resort Born From a Simple Idea</h2>
            <p>
              KooraKotta began with a simple frustration: too many resorts felt transactional —
              impressive lobbies, forgettable stays, and little real connection to the land
              around them. We set out to build something different: a village-inspired retreat
              where luxury feels personal, natural, and never performative.
            </p>
            <p>
              What started as a single wooden cottage among the trees has grown into a
              destination known for its considered design, genuine service, and effortless
              booking experience — while never losing sight of the greenery that inspired it.
            </p>
          </div>
          <div className="intro-image">
            <img
              src="https://images.unsplash.com/photo-1722255261254-51e326892548?auto=format&fit=crop&w=900&q=80"
              alt="Garden walkway leading through KooraKotta's grounds"
            />
          </div>
        </div>
      </section>

      <section className="story-section alt-bg">
        <div className="container intro-grid">
          <div className="intro-image">
            <img
              src="https://images.unsplash.com/photo-1592928038511-20202bdad1fd?auto=format&fit=crop&w=900&q=80"
              alt="Timber cottage surrounded by forest"
            />
          </div>
          <div className="intro-copy">
            <span className="eyebrow">Our Inspiration</span>
            <h2>Where Comfort Meets Craft</h2>
            <p>
              Our design language draws from the warmth of an Indian village and the polish
              of a five-star retreat — natural timber, soft lighting, and quiet luxury
              throughout. Every cottage is a balance of comfort and craftsmanship, inspired by
              the peaceful greenery of villages like KooraKotta.
            </p>
            <p>
              We believe hospitality is a craft, not a checklist — and it shows in every
              interaction, from your first booking click to your last morning walk through
              the gardens with us.
            </p>
          </div>
        </div>
      </section>

      <section className="mission-section organic-texture">
        <div className="container" style={{ textAlign: "center", maxWidth: 780, margin: "0 auto" }}>
          <span className="eyebrow">Vision &amp; Mission</span>
          <h2>To Be the Retreat Guests Return To</h2>
          <p style={{ color: "var(--muted)", fontSize: "1.05rem" }}>
            Our mission is simple: deliver a premium, seamless eco-hospitality experience that
            respects our guests' time, the land we're built on, and exceeds every expectation —
            one thoughtfully designed stay at a time.
          </p>
        </div>
      </section>

      <section className="values-section">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">What Sets Us Apart</span>
            <h2>Our Values</h2>
          </div>
          <div className="grid values-grid">
            {VALUES.map((v) => (
              <div className="card value-card" key={v.title}>
                <h4>{v.title}</h4>
                <p>{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
