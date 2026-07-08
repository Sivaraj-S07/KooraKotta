import React from "react";
import { Routes, Route, Link } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import OurStory from "./pages/OurStory";
import Rooms from "./pages/Rooms";
import Facilities from "./pages/Facilities";
import Gallery from "./pages/Gallery";
import Contact from "./pages/Contact";
import RoomDetail from "./pages/RoomDetail";
import BookingPage from "./pages/BookingPage";
import TrackBooking from "./pages/TrackBooking";
import NotFound from "./pages/NotFound";
import logo from "./assets/logo.png";

export default function PublicApp() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/our-story" element={<OurStory />} />
        <Route path="/rooms" element={<Rooms />} />
        <Route path="/rooms/:id" element={<RoomDetail />} />
        <Route path="/booking/:roomId" element={<BookingPage />} />
        <Route path="/track-booking" element={<TrackBooking />} />
        <Route path="/facilities" element={<Facilities />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <footer>
        <img src={logo} alt="KooraKotta" className="footer-logo" onError={(e) => (e.target.style.display = "none")} />
        <div className="footer-brand">KooraKotta — Reconnect With Nature. Rediscover Yourself.</div>
        <nav className="footer-links">
          <Link to="/">Home</Link>
          <Link to="/our-story">Our Story</Link>
          <Link to="/rooms">Cottages</Link>
          <Link to="/facilities">Facilities</Link>
          <Link to="/gallery">Gallery</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/track-booking">Track Booking</Link>
        </nav>
        <div className="footer-tagline">© {new Date().getFullYear()} KooraKotta Eco Resort. All rights reserved.</div>
        <Link to="/admin" className="admin-footer-link">Staff Login</Link>
      </footer>
    </>
  );
}
