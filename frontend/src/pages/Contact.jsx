import React from "react";

export default function Contact() {
  return (
    <>
      <section
        className="page-banner"
        style={{
          backgroundImage:
            "url(https://images.unsplash.com/photo-1722255261254-51e326892548?auto=format&fit=crop&w=1800&q=80)",
        }}
      >
        <div className="page-banner-overlay" />
        <div className="container page-banner-content">
          <span className="hero-eyebrow">Contact Us</span>
          <h1>We'd Love to Hear From You</h1>
          <p>Reach out for reservations, inquiries, or anything you need for your stay.</p>
        </div>
      </section>

      <div className="container" style={{ paddingTop: 60, paddingBottom: 70 }}>
        <div className="grid grid-2 contact-grid">
          <div className="card contact-info-card">
            <h3>Get in Touch</h3>

            <div className="contact-row">
              <span className="contact-icon">📍</span>
              <div>
                <strong>Address</strong>
                <p>KooraKotta Village Road, Near Forest Range, Tamil Nadu, India</p>
              </div>
            </div>

            <div className="contact-row">
              <span className="contact-icon">📞</span>
              <div>
                <strong>Phone</strong>
                <p>+91 98765 43210</p>
              </div>
            </div>

            <div className="contact-row">
              <span className="contact-icon">✉️</span>
              <div>
                <strong>Email</strong>
                <p>reservations@koorakotta.com</p>
              </div>
            </div>

            <div className="contact-row">
              <span className="contact-icon">🕑</span>
              <div>
                <strong>Business Hours</strong>
                <p>Front Desk: 24/7 · Restaurant: 6:30 AM – 11:00 PM</p>
              </div>
            </div>
          </div>

          <div className="card contact-map-card">
            <iframe
              title="KooraKotta location map"
              src="https://maps.google.com/maps?q=eco+resort&t=&z=13&ie=UTF8&iwloc=&output=embed"
              width="100%"
              height="100%"
              style={{ border: 0, minHeight: 360, borderRadius: 10 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </>
  );
}
