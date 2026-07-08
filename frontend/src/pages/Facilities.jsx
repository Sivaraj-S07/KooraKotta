import React from "react";
import {
  Wifi,
  Salad,
  Waves,
  CarFront,
  Snowflake,
  BellRing,
  Clock,
  ShieldCheck,
  Dumbbell,
  Wind,
  Sparkles,
  Utensils,
  Wine,
  Bus,
  Presentation,
  PawPrint,
  ArrowUpDown,
} from "lucide-react";

// Every facility is represented by a real, high-quality photo (rather than a
// generic icon) so guests get an actual sense of the amenity, plus a small
// icon chip for quick visual scanning. Images are optimized (Unsplash's own
// resize params keep each under ~40KB) so the added visuals don't slow the
// page down.
const FACILITIES = [
  {
    icon: Wifi,
    title: "Free Wi-Fi",
    text: "High-speed wireless internet throughout the property, including every garden cottage.",
    image: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: Salad,
    title: "Farm-to-Table Restaurant",
    text: "An in-house restaurant serving refined local cuisine grown in our own gardens, all day.",
    image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: Waves,
    title: "Swimming Pool",
    text: "A tranquil outdoor pool framed by greenery, with loungers open year-round for guests.",
    image: "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: CarFront,
    title: "Car Parking",
    text: "Complimentary on-site parking with valet service available on request.",
    image: "https://images.unsplash.com/photo-1470224114660-3f6686c562eb?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: Snowflake,
    title: "Air Conditioning",
    text: "Individually controlled climate comfort in every cottage and suite.",
    image: "https://images.unsplash.com/photo-1631048283679-92a2abdc95e0?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: BellRing,
    title: "Room Service",
    text: "Round-the-clock in-room dining, from light bites to full meals.",
    image: "https://images.unsplash.com/photo-1568084680786-a84f91d1153c?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: Clock,
    title: "24/7 Reception",
    text: "Our front desk team is on hand around the clock for check-in, requests, or assistance.",
    image: "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: ShieldCheck,
    title: "CCTV Security",
    text: "Monitored grounds and secure key access for complete peace of mind.",
    image: "https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: Dumbbell,
    title: "Fitness Gym",
    text: "A fully equipped fitness centre with modern gear, open through the day.",
    image: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: Sparkles,
    title: "Luxury Spa",
    text: "Rejuvenating spa treatments and massage therapy in a serene garden setting.",
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: Wind,
    title: "Laundry Service",
    text: "Same-day laundry and pressing service, returned fresh to your room.",
    image: "https://images.unsplash.com/photo-1545173168-9f1947eebb7f?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: Utensils,
    title: "Breakfast",
    text: "A hearty breakfast spread of local and continental favourites to start your day.",
    image: "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: Wine,
    title: "Bar & Lounge",
    text: "A relaxed bar with local and international beverages, open into the evening.",
    image: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: Bus,
    title: "Airport Shuttle",
    text: "Scheduled shuttle runs to and from the airport and the town centre.",
    image: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: Presentation,
    title: "Conference Hall",
    text: "A spacious, well-equipped hall for meetings, seminars, and private events.",
    image: "https://images.unsplash.com/photo-1505409859467-3a796fd5798e?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: PawPrint,
    title: "Pet Friendly",
    text: "Thoughtful amenities and care for guests travelling with their pets.",
    image: "https://images.unsplash.com/photo-1601758228041-3caa4d3d0abb?w=700&q=80&auto=format&fit=crop",
  },
  {
    icon: ArrowUpDown,
    title: "Elevator Access",
    text: "Smooth, convenient elevator access to every floor of the property.",
    image: "https://images.unsplash.com/photo-1519642918688-7e43b19245d8?w=700&q=80&auto=format&fit=crop",
  },
];

export default function Facilities() {
  return (
    <>
      <section
        className="page-banner"
        style={{
          backgroundImage:
            "url(https://images.unsplash.com/photo-1761744434194-215434982be2?auto=format&fit=crop&w=1800&q=80)",
        }}
      >
        <div className="page-banner-overlay" />
        <div className="container page-banner-content">
          <span className="hero-eyebrow">Facilities</span>
          <h1>Everything You Need, Beautifully Delivered</h1>
          <p>Premium amenities set among fresh greenery, designed around your comfort.</p>
        </div>
      </section>

      <div className="container" style={{ paddingTop: 60, paddingBottom: 70 }}>
        <div className="grid facilities-grid">
          {FACILITIES.map((f) => (
            <div className="card facility-card" key={f.title}>
              <div className="facility-card-image-wrap">
                <img src={f.image} alt={f.title} className="facility-card-image" loading="lazy" />
                <span className="facility-card-icon-chip" aria-hidden="true">
                  <f.icon size={20} strokeWidth={2} />
                </span>
              </div>
              <div className="facility-card-body">
                <h4>{f.title}</h4>
                <p>{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
