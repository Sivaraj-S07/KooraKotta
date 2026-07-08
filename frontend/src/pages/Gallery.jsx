import React, { useState } from "react";

const CATEGORIES = ["All", "Exterior", "Cottages", "Rooms", "Dining", "Facilities", "Surroundings"];

const IMAGES = [
  { src: "https://images.unsplash.com/photo-1758637689126-2598f5b17ceb?auto=format&fit=crop&w=900&q=80", category: "Exterior", alt: "KooraKotta set among misty green hills at sunrise" },
  { src: "https://images.unsplash.com/photo-1759389964108-1940ff61db0e?auto=format&fit=crop&w=900&q=80", category: "Cottages", alt: "Wooden cottage nestled in lush greenery" },
  { src: "https://images.unsplash.com/photo-1592928038511-20202bdad1fd?auto=format&fit=crop&w=900&q=80", category: "Exterior", alt: "Timber cottage surrounded by forest" },
  { src: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=900&q=80", category: "Rooms", alt: "Premium garden cottage interior" },
  { src: "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80", category: "Rooms", alt: "Suite bedroom with natural light" },
  { src: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=80", category: "Dining", alt: "Farm-to-table dining under the trees" },
  { src: "https://images.unsplash.com/photo-1761744434194-215434982be2?auto=format&fit=crop&w=900&q=80", category: "Facilities", alt: "Natural swimming pool framed by greenery" },
  { src: "https://images.unsplash.com/photo-1722255261254-51e326892548?auto=format&fit=crop&w=900&q=80", category: "Surroundings", alt: "Wooden walkway through the garden grounds" },
  { src: "https://images.unsplash.com/photo-1590073844006-33379778ae09?auto=format&fit=crop&w=900&q=80", category: "Rooms", alt: "Natural stone bathroom detail" },
];

export default function Gallery() {
  const [active, setActive] = useState("All");
  const [lightbox, setLightbox] = useState(null);

  const filtered = active === "All" ? IMAGES : IMAGES.filter((img) => img.category === active);

  return (
    <>
      <section
        className="page-banner"
        style={{
          backgroundImage:
            "url(https://images.unsplash.com/photo-1759389964108-1940ff61db0e?auto=format&fit=crop&w=1800&q=80)",
        }}
      >
        <div className="page-banner-overlay" />
        <div className="container page-banner-content">
          <span className="hero-eyebrow">Gallery</span>
          <h1>A Closer Look at KooraKotta</h1>
          <p>Explore our gardens, cottages, and the natural experience that awaits.</p>
        </div>
      </section>

      <div className="container" style={{ paddingTop: 40, paddingBottom: 70 }}>
        <div className="gallery-tabs">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              className={active === c ? "active" : ""}
              onClick={() => setActive(c)}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="gallery-grid">
          {filtered.map((img, i) => (
            <div className="gallery-item" key={i} onClick={() => setLightbox(img)}>
              <img src={img.src} alt={img.alt} loading="lazy" />
              <div className="gallery-item-overlay">
                <span>{img.category}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox(null)}>
          <img src={lightbox.src} alt={lightbox.alt} />
          <button className="lightbox-close" onClick={() => setLightbox(null)}>
            ✕
          </button>
        </div>
      )}
    </>
  );
}
