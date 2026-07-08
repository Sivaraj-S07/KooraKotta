const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const { DEFAULT_ROOM_TYPE_PRICING } = require("../src/lib/roomTypePricing");

const prisma = new PrismaClient();

// Capacity is intentionally NOT part of the fixed pricing map — it stays as
// its own per-type default here, unchanged from before. Price always comes
// from DEFAULT_ROOM_TYPE_PRICING so seeded data can never drift from the
// fixed prices enforced by the admin API.
const ROOM_TYPES = [
  { type: "Standard", price: DEFAULT_ROOM_TYPE_PRICING["Standard"], capacity: 2 },
  { type: "Deluxe", price: DEFAULT_ROOM_TYPE_PRICING["Deluxe"], capacity: 2 },
  { type: "Family Room", price: DEFAULT_ROOM_TYPE_PRICING["Family Room"], capacity: 4 },
  { type: "Executive Suite", price: DEFAULT_ROOM_TYPE_PRICING["Executive Suite"], capacity: 3 },
  { type: "Presidential Suite", price: DEFAULT_ROOM_TYPE_PRICING["Presidential Suite"], capacity: 4 },
];

const IMAGES = [
  "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800",
  "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800",
  "https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=800",
];

// Resort-wide amenities/add-ons catalogue for the Amenities module. Applies
// to every room — guests pick any of these on the Booking page and the cost
// is added to their total. Price of 0 means the amenity is complimentary
// (still shown to guests, just with no additional charge).
const HOTEL_AMENITIES = [
  { name: "Airport Pickup", price: 800, description: "Comfortable pickup from the airport straight to the resort.", image: "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=600" },
  { name: "Airport Drop", price: 800, description: "Timely drop-off to the airport at the end of your stay.", image: "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=600" },
  { name: "Car Rental", price: 1500, description: "Self-drive or chauffeur-ready cars available by the day.", image: "https://images.unsplash.com/photo-1502877338535-766e1452684a?w=600" },
  { name: "Chauffeur Service", price: 1200, description: "A dedicated driver for local trips and sightseeing.", image: "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=600" },
  { name: "Taxi Booking", price: 300, description: "On-call taxi booking assistance for local travel.", image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=600" },
  { name: "Parking", price: 0, description: "Secure on-site parking for self-driven guests.", image: "https://images.unsplash.com/photo-1470224114660-3f6686c562eb?w=600" },
  { name: "Free Wi-Fi", price: 0, description: "High-speed wireless internet across the property.", image: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600" },
  { name: "Breakfast", price: 400, description: "A hearty breakfast spread to start your day.", image: "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=600" },
  { name: "Lunch", price: 550, description: "A wholesome multi-course lunch, veg and non-veg options.", image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600" },
  { name: "Dinner", price: 600, description: "A relaxed evening dinner with regional and global dishes.", image: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600" },
  { name: "Swimming Pool", price: 0, description: "Open-air swimming pool with poolside loungers.", image: "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=600" },
  { name: "Gym", price: 0, description: "Fully equipped fitness centre, open through the day.", image: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600" },
  { name: "Spa", price: 2000, description: "Rejuvenating spa treatments and massage therapy.", image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=600" },
  { name: "Laundry", price: 250, description: "Same-day laundry and pressing service.", image: "https://images.unsplash.com/photo-1545173168-9f1947eebb7f?w=600" },
  { name: "Room Service", price: 150, description: "Round-the-clock in-room dining and requests.", image: "https://images.unsplash.com/photo-1568084680786-a84f91d1153c?w=600" },
  { name: "Conference Hall", price: 3500, description: "A spacious hall for meetings, seminars, and events.", image: "https://images.unsplash.com/photo-1505409859467-3a796fd5798e?w=600" },
  { name: "Meeting Room", price: 1500, description: "A private, well-equipped room for smaller meetings.", image: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=600" },
  { name: "Extra Bed", price: 500, description: "An additional bed set up in your room.", image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600" },
  { name: "Baby Crib", price: 200, description: "A safe, comfortable crib for your little one.", image: "https://images.unsplash.com/photo-1586683086565-cd1a8f5d1f38?w=600" },
  { name: "Bicycle Rental", price: 200, description: "Bicycles available to explore the grounds and nearby trails.", image: "https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=600" },
  { name: "Travel Assistance", price: 0, description: "Help with itineraries, permits, and local travel tips.", image: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=600" },
  { name: "Tour Guide", price: 1000, description: "A local guide for nature trails and sightseeing.", image: "https://images.unsplash.com/photo-1521651201144-634f700b36ef?w=600" },
  { name: "Luggage Storage", price: 0, description: "Secure storage for early arrivals and late departures.", image: "https://images.unsplash.com/photo-1565891741441-64926e441838?w=600" },
  { name: "Doctor on Call", price: 500, description: "On-call medical assistance whenever you need it.", image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=600" },
  { name: "Pet Friendly Service", price: 300, description: "Amenities and care for guests travelling with pets.", image: "https://images.unsplash.com/photo-1601758228041-3caa4d3d0abb?w=600" },
  { name: "Coffee Shop", price: 0, description: "An on-site café serving coffee, tea, and light bites.", image: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=600" },
  { name: "Restaurant", price: 0, description: "Our in-house restaurant serving all-day dining.", image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600" },
  { name: "Bar", price: 0, description: "A relaxed bar with local and international beverages.", image: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=600" },
  { name: "Shuttle Service", price: 400, description: "Scheduled shuttle runs to nearby landmarks and the town centre.", image: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=600" },
];

function pick(arr, i) {
  return arr[i % arr.length];
}

async function main() {
  console.log("Seeding KooraKotta database...");

  const adminPassword = await bcrypt.hash("Admin@12345", 12);
  await prisma.user.upsert({
    where: { email: "admin@koorakotta.com" },
    update: {},
    create: {
      name: "KooraKotta Admin",
      email: "admin@koorakotta.com",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });

  const customerPassword = await bcrypt.hash("Customer@12345", 12);
  await prisma.user.upsert({
    where: { email: "customer@koorakotta.com" },
    update: {},
    create: {
      name: "Sample Customer",
      email: "customer@koorakotta.com",
      passwordHash: customerPassword,
      role: "CUSTOMER",
    },
  });

  // Room Types: one RoomType row per distinct label used below, so every
  // seeded room can link to a proper RoomType record from the start.
  const roomTypeRecords = {};
  for (const info of ROOM_TYPES) {
    roomTypeRecords[info.type] = await prisma.roomType.upsert({
      where: { name: info.type },
      update: {},
      create: {
        name: info.type,
        description: `${info.type} — comfortable accommodation sleeping up to ${info.capacity} guests.`,
        isActive: true,
      },
    });
  }

  const DEFAULT_AMENITIES = {
    Standard: ["Free WiFi", "Air Conditioning"],
    Deluxe: ["Free WiFi", "Air Conditioning", "Mini Bar"],
    "Family Room": ["Free WiFi", "Air Conditioning", "Extra Beds"],
    "Executive Suite": ["Free WiFi", "Air Conditioning", "Mini Bar", "City View"],
    "Presidential Suite": ["Free WiFi", "Air Conditioning", "Mini Bar", "Butler Service", "City View"],
  };

  const TOTAL_ROOMS = 35;
  const statusesForDemo = ["AVAILABLE", "AVAILABLE", "AVAILABLE", "AVAILABLE", "UNAVAILABLE"];

  for (let i = 1; i <= TOTAL_ROOMS; i++) {
    const floor = Math.ceil(i / 10);
    const roomNumber = `${floor}0${i % 10 === 0 ? 10 : i % 10}`;
    const typeInfo = pick(ROOM_TYPES, i);
    const status = pick(statusesForDemo, i);

    await prisma.room.upsert({
      where: { roomNumber },
      update: {},
      create: {
        roomNumber,
        roomType: typeInfo.type,
        roomTypeId: roomTypeRecords[typeInfo.type].id,
        floor,
        capacity: typeInfo.capacity,
        price: typeInfo.price,
        description: `A comfortable ${typeInfo.type.toLowerCase()} on floor ${floor}, sleeps up to ${typeInfo.capacity} guests. Features modern amenities and a relaxing atmosphere.`,
        images: [pick(IMAGES, i), pick(IMAGES, i + 1)],
        amenities: DEFAULT_AMENITIES[typeInfo.type] || ["Free WiFi", "Air Conditioning"],
        status,
      },
    });
  }

  for (const info of HOTEL_AMENITIES) {
    await prisma.amenity.upsert({
      where: { name: info.name },
      update: {},
      create: {
        name: info.name,
        description: info.description,
        imageUrl: info.image,
        price: info.price,
        isActive: true,
      },
    });
  }

  console.log(
    `Seeded ${ROOM_TYPES.length} room types, ${TOTAL_ROOMS} rooms, ${HOTEL_AMENITIES.length} amenities, 1 admin user, 1 sample customer.`
  );
  console.log("Admin login: admin@koorakotta.com / Admin@12345");
  console.log("Customer login: customer@koorakotta.com / Customer@12345");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
