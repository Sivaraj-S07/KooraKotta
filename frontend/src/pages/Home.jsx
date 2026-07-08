import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Leaf,
  TreePalm,
  KeyRound,
  HeartHandshake,
  Wifi,
  Salad,
  Waves,
  CarFront,
  BellRing,
  ShieldCheck,
  Trees,
  Bird,
  Droplets,
  Wheat,
  Compass,
  Bike,
  Flame,
  Tent,
  MapPin,
  Phone,
  Mail,
} from "lucide-react";
import api from "../api";
import RoomCard from "../components/RoomCard";
import { Loader, LeafDecor, Reveal } from "../components/Common";
import "../styles/home-premium.css";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1561521094-042942434853?auto=format&fit=crop&w=1800&q=80";

const HIGHLIGHTS = [
  {
    icon: Leaf,
    title: "Nature-First Design",
    text: "Heritage-style cottages set among coconut groves, built to help you slow down.",
  },
  {
    icon: TreePalm,
    title: "Real-Time Availability",
    text: "See live cottage status the moment you browse — no waiting, no surprises.",
  },
  {
    icon: KeyRound,
    title: "Book in Seconds",
    text: "No account needed. Pick your cottage, share a few details, you're confirmed.",
  },
  {
    icon: HeartHandshake,
    title: "Authentic Tamil Hospitality",
    text: "Warm, village-rooted service that treats every guest like family.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "Waking up to birdsong and coconut palms, in a cottage this beautifully made — KooraKotta felt like a real Tamil village.",
    name: "Ananya R.",
    stay: "Executive Cottage",
  },
  {
    quote:
      "The booking took less than a minute and the heritage cottage exceeded every expectation. Quiet, natural luxury done right.",
    name: "Meera S.",
    stay: "Deluxe Cottage",
  },
  {
    quote:
      "A genuinely warm, rooted-in-tradition stay. The courtyards, the timber pillars, the quiet — it restored something in us.",
    name: "Priya & Karan",
    stay: "Family Cottage",
  },
];

const FACILITY_PREVIEW = [
  { icon: Wifi, label: "Free Wi-Fi" },
  { icon: Salad, label: "Farm-to-Table Dining" },
  { icon: Waves, label: "Natural Swimming Pool" },
  { icon: CarFront, label: "Valet Parking" },
  { icon: BellRing, label: "24/7 Cottage Service" },
  { icon: ShieldCheck, label: "Round-the-Clock Security" },
];

const STATS = [
  { value: "12+", label: "Years of Hospitality" },
  { value: "8,500+", label: "Happy Guests Hosted" },
  { value: "42", label: "Signature Cottages" },
  { value: "4.9★", label: "Average Guest Rating" },
];

const SURROUNDINGS = [
  {
    icon: Trees,
    label: "Coconut Groves & Farmland",
    image:
      "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1200&q=80",
  },
  {
    icon: Droplets,
    label: "Natural Streams",
    image:
      "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=800&q=80",
  },
  {
    icon: Bird,
    label: "Native Birdlife",
    image:
      "https://images.unsplash.com/photo-1444464666168-49d633b86797?auto=format&fit=crop&w=800&q=80",
  },
  {
    icon: Wheat,
    label: "Open Paddy Fields",
    image:
      "https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=800&q=80",
  },
  {
    icon: TreePalm,
    label: "Misty Forest Trails",
    image:
      "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&q=80",
  },
];

const ADVENTURES = [
  { icon: Compass, title: "Nature Trail Trekking", text: "Guided walks through coconut groves and forest fringes at sunrise." },
  { icon: Bike, title: "Countryside Cycling", text: "Pedal through quiet farm roads and village lanes at your own pace." },
  { icon: Flame, title: "Bonfire Nights", text: "Gather under the stars for storytelling, music, and warm village hospitality." },
  { icon: Bird, title: "Bird Watching", text: "Spot native and migratory birds across the estate's wetlands and groves." },
  { icon: Tent, title: "Farm & Village Tours", text: "Walk working farms and meet the village artisans who shape KooraKotta." },
  { icon: Waves, title: "Natural Swimming Pool", text: "Cool off in a spring-fed pool framed by palms and open sky." },
];

const CONTACT_PREVIEW = [
  { icon: MapPin, title: "Visit Us", text: "KooraKotta Village Road, Near Forest Range, Tamil Nadu" },
  { icon: Phone, title: "Call Us", text: "+91 98765 43210" },
  { icon: Mail, title: "Email Us", text: "reservations@koorakotta.com" },
];

export default function Home() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get("/rooms", { params: { status: "AVAILABLE" } })
      .then(({ data }) => active && setRooms((data.rooms || []).slice(0, 3)))
      .catch(() => active && setRooms([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="home-premium">
      {/* HERO */}
      <section className="hero premium-hero home-hero" style={{ backgroundImage: `url(${HERO_IMAGE})` }}>
        <div className="hero-overlay" />
        <div className="hp-hero-orbs" aria-hidden="true">
          <span className="hp-hero-orb o1" />
          <span className="hp-hero-orb o2" />
          <span className="hp-hero-orb o3" />
        </div>
        <LeafDecor className="leaf-decor-left hp-hero-leaf" />
        <LeafDecor className="leaf-decor-right hp-hero-leaf" flip />
        <div className="container hero-content">
          <div className="hp-hero-brand-glow" aria-hidden="true" />
          <h1 className="hero-title-main hero-title-solo">
            Welcome to <span className="neon-text">KooraKotta</span>
          </h1>
          <div className="hp-hero-actions">
            <Link to="/rooms" className="btn btn-gold hero-cta">Discover Rooms</Link>
            <Link to="/our-story" className="btn btn-outline-gold hero-cta">Our Story</Link>
          </div>
        </div>
        <a href="#brand-intro" className="hero-scroll-cue" aria-label="Scroll to discover">
          <span className="hp-scroll-mouse" aria-hidden="true">
            <span className="hp-scroll-wheel" />
          </span>
          <span className="hp-scroll-label">Scroll to Discover</span>
          <span className="hp-scroll-chevrons" aria-hidden="true">
            <svg viewBox="0 0 12 7" fill="none"><path d="M1 1L6 6L11 1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <svg viewBox="0 0 12 7" fill="none"><path d="M1 1L6 6L11 1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        </a>
      </section>

      {/* BRAND INTRO */}
      <section id="brand-intro" className="intro-section">
        <LeafDecor className="leaf-decor-left" />
        <LeafDecor className="leaf-decor-right" flip />
        <div className="container intro-grid">
          <Reveal className="intro-image" as="div">
            <img
              src="https://images.unsplash.com/photo-1595757200517-9a96d4c8bc2c?auto=format&fit=crop&w=900&q=80"
              alt="Traditional wooden village cottage set among green Tamil Nadu farmland"
            />
          </Reveal>
          <Reveal className="intro-copy" as="div" delay={120}>
            <span className="eyebrow leaf"><Leaf size={13} strokeWidth={2.2} /> Our Village</span>
            <h2>Reimagining Our Village</h2>
            <p>
              Set among coconut groves and open farmland, KooraKotta brings the warmth of a
              traditional Tamil Nadu village to life — terracotta-tiled roofs, timber
              pillars, and courtyards built the way our grandparents built them.
            </p>
            <p>
              Every cottage is a quiet escape from the everyday: birdsong at sunrise, home-style
              meals, and a village pace of life that asks nothing of you but to slow down.
            </p>
            <Link to="/our-story" className="link-arrow">
              Discover our story →
            </Link>
          </Reveal>
        </div>
      </section>

      {/* STATS BAND */}
      <section className="stats-band">
        <div className="container stats-grid">
          {STATS.map((s, i) => (
            <Reveal className="stat-item" as="div" key={s.label} delay={i * 90}>
              <span className="stat-value">{s.value}</span>
              <span className="stat-label">{s.label}</span>
            </Reveal>
          ))}
        </div>
      </section>

      {/* HIGHLIGHTS — Why Choose KooraKotta */}
      <section className="features-strip">
        <LeafDecor className="leaf-decor-left" />
        <LeafDecor className="leaf-decor-right" flip />
        <div className="container">
          <Reveal className="section-heading" as="div">
            <span className="eyebrow">Why Choose KooraKotta</span>
            <h2>Built Around Your Comfort</h2>
          </Reveal>
          <div className="comfort-list">
            {HIGHLIGHTS.map((f, i) => (
              <Reveal className="comfort-item" as="div" key={f.title} delay={i * 90}>
                <div className="comfort-item-icon"><f.icon size={24} strokeWidth={1.75} /></div>
                <div className="comfort-item-body">
                  <h4>{f.title}</h4>
                  <p>{f.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED ROOMS — Luxury Rooms */}
      <section id="signature-cottages" className="container" style={{ paddingTop: 70, paddingBottom: 20 }}>
        <Reveal className="section-heading" as="div">
          <span className="eyebrow">Luxury Rooms</span>
          <h2>Our Signature Cottages</h2>
          <p>A glimpse of the comfort waiting for you at KooraKotta.</p>
        </Reveal>

        {loading ? (
          <Loader label="Loading featured cottages..." />
        ) : rooms.length === 0 ? (
          <p style={{ textAlign: "center", color: "var(--muted)" }}>
            Cottages will appear here shortly — please check the Rooms page.
          </p>
        ) : (
          <div className="grid grid-rooms">
            {rooms.map((room, i) => (
              <Reveal as="div" key={room.id} delay={i * 90}>
                <RoomCard room={room} />
              </Reveal>
            ))}
          </div>
        )}

        <div style={{ textAlign: "center", marginTop: 36 }}>
          <Link to="/rooms" className="btn btn-primary">
            View All Cottages
          </Link>
        </div>
      </section>

      {/* NATURAL SURROUNDINGS */}
      <section className="surroundings-section">
        <div className="container">
          <Reveal className="section-heading" as="div">
            <span className="eyebrow">Natural Surroundings</span>
            <h2>Immersed in the Countryside</h2>
            <p>Coconut groves, open farmland, and forest edges — right outside your door.</p>
          </Reveal>
          <div className="surroundings-grid">
            {SURROUNDINGS.map((s, i) => (
              <Reveal className="surround-item" as="div" key={s.label} delay={i * 80}>
                <img src={s.image} alt={s.label} loading="lazy" />
                <div className="surround-item-label">
                  <s.icon size={16} strokeWidth={2} />
                  <span>{s.label}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ADVENTURE EXPERIENCES */}
      <section className="adventure-section">
        <div className="container">
          <Reveal className="section-heading light" as="div">
            <span className="eyebrow">Adventure Experiences</span>
            <h2 style={{ color: "var(--white)" }}>Adventures Woven Into Village Life</h2>
            <p>From dawn treks to fireside evenings, every day at KooraKotta invites you outside.</p>
          </Reveal>
          <div className="adventure-grid">
            {ADVENTURES.map((a, i) => (
              <Reveal className="adventure-card glass neon-glow-hover" as="div" key={a.title} delay={i * 80}>
                <div className="adventure-card-icon"><a.icon size={26} strokeWidth={1.75} /></div>
                <h4>{a.title}</h4>
                <p>{a.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FACILITIES PREVIEW — Premium Facilities */}
      <section className="facility-preview-section organic-texture">
        <div className="container">
          <Reveal className="section-heading light" as="div">
            <span className="eyebrow">Premium Facilities</span>
            <h2>Everything You Need, Beautifully Delivered</h2>
          </Reveal>
          <div className="facility-preview-grid">
            {FACILITY_PREVIEW.map((f, i) => (
              <Reveal className="facility-chip" as="div" key={f.label} delay={i * 70}>
                <span className="facility-chip-icon"><f.icon size={22} strokeWidth={1.75} /></span>
                <span>{f.label}</span>
              </Reveal>
            ))}
          </div>
          <div style={{ textAlign: "center", marginTop: 30 }}>
            <Link to="/facilities" className="link-arrow light">
              View all facilities →
            </Link>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS — Guest Experience */}
      <section className="testimonial-section">
        <div className="container">
          <Reveal className="section-heading" as="div">
            <span className="eyebrow">Guest Experience</span>
            <h2>What Our Guests Say</h2>
          </Reveal>
          <div className="grid testimonial-grid">
            {TESTIMONIALS.map((t, i) => (
              <Reveal className="testimonial-card" as="div" key={t.name} delay={i * 90}>
                <div className="quote-mark">“</div>
                <p className="testimonial-quote">{t.quote}</p>
                <div className="testimonial-author">
                  <strong>{t.name}</strong>
                  <span>{t.stay}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT PREVIEW */}
      <section className="contact-preview-section">
        <div className="container">
          <Reveal className="section-heading" as="div">
            <span className="eyebrow">Get In Touch</span>
            <h2>We're Here to Help</h2>
            <p>Questions about your stay? Reach out anytime.</p>
          </Reveal>
          <div className="contact-preview-grid">
            {CONTACT_PREVIEW.map((c, i) => (
              <Reveal className="card contact-preview-card neon-glow-hover" as="div" key={c.title} delay={i * 90}>
                <div className="contact-preview-icon"><c.icon size={22} strokeWidth={1.75} /></div>
                <h4>{c.title}</h4>
                <p>{c.text}</p>
              </Reveal>
            ))}
          </div>
          <div style={{ textAlign: "center", marginTop: 30 }}>
            <Link to="/contact" className="btn btn-gold">
              Contact Us
            </Link>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="cta-band organic-texture">
        <LeafDecor className="leaf-decor-left" />
        <LeafDecor className="leaf-decor-right" flip />
        <Reveal className="container cta-band-inner" as="div">
          <h2>Ready for Your Stay at KooraKotta?</h2>
          <p>Real-time availability. No sign-up required. Confirmed in moments.</p>
          <Link to="/rooms" className="btn btn-gold hero-cta">
            Book Your Cottage
          </Link>
        </Reveal>
      </section>
    </div>
  );
}
