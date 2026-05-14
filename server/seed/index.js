import dns from "dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);

import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import OrganizerProfile from "../models/OrganizerProfile.js";
import EventCategory from "../models/EventCategory.js";
import Event from "../models/Event.js";
import TicketType from "../models/TicketType.js";
import ScheduleActivity from "../models/ScheduleActivity.js";
import Ticket from "../models/Ticket.js";
import QRCode from "../models/QRCode.js";
import Notification from "../models/Notification.js";
import UserNotification from "../models/UserNotification.js";
import Feedback from "../models/Feedback.js";
import Attendance from "../models/Attendance.js";
import StaffAssignment from "../models/StaffAssignment.js";
import Vendor from "../models/Vendor.js";
import Favorite from "../models/Favorite.js";
import EmailLog from "../models/EmailLog.js";
import PromoCode from "../models/PromoCode.js";

dotenv.config();

const shouldReset = process.argv.includes("--reset");

const daysFromNow = (days, hour = 18, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
};

const posterPalette = {
  Workshop: ["#0f766e", "#2dd4bf"],
  Conference: ["#2563eb", "#60a5fa"],
  Music: ["#7c3aed", "#ec4899"],
  Sports: ["#ea580c", "#facc15"],
  Technology: ["#111827", "#0ea5e9"],
  Career: ["#16a34a", "#4ade80"],
  University: ["#1d4ed8", "#93c5fd"],
  "Food Festival": ["#b45309", "#fb923c"],
  "Art Exhibition": ["#db2777", "#f9a8d4"],
  Networking: ["#0f172a", "#64748b"],
  Charity: ["#be123c", "#fb7185"],
  Business: ["#0f766e", "#22c55e"],
};

const createPosterDataUrl = ({ title, categoryName, location }) => {
  const [primary, secondary] = posterPalette[categoryName] || ["#0f766e", "#f97316"];
  const safeTitle = title.replace(/&/g, "&amp;");
  const safeCategory = categoryName.replace(/&/g, "&amp;");
  const safeLocation = location.replace(/&/g, "&amp;");

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1400" height="900" viewBox="0 0 1400 900">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${primary}" />
          <stop offset="100%" stop-color="${secondary}" />
        </linearGradient>
      </defs>
      <rect width="1400" height="900" fill="url(#bg)" rx="40" />
      <circle cx="1180" cy="140" r="190" fill="rgba(255,255,255,0.12)" />
      <circle cx="170" cy="760" r="220" fill="rgba(255,255,255,0.08)" />
      <rect x="90" y="90" width="230" height="52" rx="26" fill="rgba(255,255,255,0.16)" />
      <text x="205" y="124" font-size="24" text-anchor="middle" font-family="Arial, sans-serif" fill="white">${safeCategory}</text>
      <text x="90" y="270" font-size="78" font-weight="700" font-family="Arial, sans-serif" fill="white">${safeTitle}</text>
      <text x="90" y="760" font-size="34" font-family="Arial, sans-serif" fill="rgba(255,255,255,0.92)">${safeLocation}</text>
      <text x="90" y="820" font-size="26" font-family="Arial, sans-serif" fill="rgba(255,255,255,0.82)">EventSphere Demo Collection</text>
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

const eventDefinitions = [
  {
    eventName: "Future Builders Hack Night",
    categoryName: "Technology",
    description:
      "An evening build sprint for student founders, frontend developers, and curious product people working on web and AI prototypes.",
    location: "Beirut Digital District",
    eventDate: daysFromNow(4, 19, 0),
    status: "upcoming",
    budget: 4500,
    capacityLimit: 180,
    imageUrl:
      "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1400&q=80",
    featured: true,
    organizerEmail: "omar@eventsphere.demo",
    tags: ["AI", "Startups", "Hands-on"],
    ticketTypes: [
      { typeName: "General", price: 18, quota: 110, soldCount: 36 },
      { typeName: "Builder Pass", price: 35, quota: 50, soldCount: 24 },
      { typeName: "Mentor Circle", price: 60, quota: 20, soldCount: 10 },
    ],
  },
  {
    eventName: "Design Systems Masterclass",
    categoryName: "Workshop",
    description:
      "A polished workshop on visual hierarchy, reusable components, and shipping a coherent interface across web apps.",
    location: "Antelias Creative Campus",
    eventDate: daysFromNow(6, 17, 30),
    status: "upcoming",
    budget: 3200,
    capacityLimit: 90,
    imageUrl:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1400&q=80",
    featured: true,
    organizerEmail: "omar@eventsphere.demo",
    tags: ["UI", "UX", "Product Design"],
    ticketTypes: [
      { typeName: "Workshop Seat", price: 40, quota: 70, soldCount: 31 },
      { typeName: "Studio Critique", price: 75, quota: 20, soldCount: 9 },
    ],
  },
  {
    eventName: "Mediterranean Food Street Festival",
    categoryName: "Food Festival",
    description:
      "A two-day open-air festival bringing together local food trucks, artisan desserts, live cooking stations, and family entertainment.",
    location: "Beirut Waterfront",
    eventDate: daysFromNow(9, 16, 0),
    status: "upcoming",
    budget: 12000,
    capacityLimit: 800,
    imageUrl:
      "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1400&q=80",
    featured: true,
    organizerEmail: "maya@eventsphere.demo",
    tags: ["Family", "Food Trucks", "Weekend"],
    ticketTypes: [
      { typeName: "Day Pass", price: 12, quota: 500, soldCount: 220 },
      { typeName: "Weekend Pass", price: 20, quota: 220, soldCount: 98 },
      { typeName: "VIP Lounge", price: 55, quota: 80, soldCount: 36 },
    ],
  },
  {
    eventName: "Campus Career Launch Fair",
    categoryName: "Career",
    description:
      "Recruiters, startup founders, and HR leaders meet graduating students for CV reviews, internships, and full-time openings.",
    location: "LAU Byblos Campus",
    eventDate: daysFromNow(11, 10, 0),
    status: "upcoming",
    budget: 6500,
    capacityLimit: 350,
    imageUrl:
      "https://images.unsplash.com/photo-1515169067868-5387ec356754?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "karim@eventsphere.demo",
    tags: ["Recruitment", "Students", "Networking"],
    ticketTypes: [
      { typeName: "Student Pass", price: 0, quota: 260, soldCount: 145 },
      { typeName: "Professional Pass", price: 15, quota: 60, soldCount: 22 },
      { typeName: "VIP Recruiter", price: 45, quota: 30, soldCount: 12 },
    ],
  },
  {
    eventName: "Women in Product Summit",
    categoryName: "Conference",
    description:
      "A leadership summit featuring product managers, growth leaders, and founders sharing practical lessons on shipping ambitious products.",
    location: "Forum de Beyrouth",
    eventDate: daysFromNow(14, 9, 30),
    status: "upcoming",
    budget: 18000,
    capacityLimit: 500,
    imageUrl:
      "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1400&q=80",
    featured: true,
    organizerEmail: "omar@eventsphere.demo",
    tags: ["Leadership", "Product", "Conference"],
    ticketTypes: [
      { typeName: "Standard", price: 65, quota: 320, soldCount: 120 },
      { typeName: "Executive", price: 120, quota: 130, soldCount: 42 },
      { typeName: "Student", price: 25, quota: 50, soldCount: 19 },
    ],
  },
  {
    eventName: "Night Run for Literacy",
    categoryName: "Charity",
    description:
      "A community 5K and fundraising evening supporting regional literacy programs, with warm-up sessions and sponsor activations.",
    location: "Downtown Beirut",
    eventDate: daysFromNow(16, 20, 0),
    status: "upcoming",
    budget: 5400,
    capacityLimit: 420,
    imageUrl:
      "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "maya@eventsphere.demo",
    tags: ["Fundraiser", "Community", "Outdoor"],
    ticketTypes: [
      { typeName: "Runner Entry", price: 20, quota: 280, soldCount: 94 },
      { typeName: "Supporter Entry", price: 12, quota: 100, soldCount: 30 },
      { typeName: "Team Pack", price: 70, quota: 40, soldCount: 9 },
    ],
  },
  {
    eventName: "Startup Weekend Demo Arena",
    categoryName: "Business",
    description:
      "Startup teams pitch live after a fast-paced weekend of ideation, prototyping, customer interviews, and investor feedback.",
    location: "Tripoli Innovation Factory",
    eventDate: daysFromNow(18, 18, 30),
    status: "upcoming",
    budget: 8200,
    capacityLimit: 260,
    imageUrl:
      "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "omar@eventsphere.demo",
    tags: ["Pitching", "Investors", "Startups"],
    ticketTypes: [
      { typeName: "Audience", price: 22, quota: 180, soldCount: 63 },
      { typeName: "Investor Access", price: 90, quota: 35, soldCount: 11 },
      { typeName: "Founder Lounge", price: 55, quota: 45, soldCount: 18 },
    ],
  },
  {
    eventName: "Rooftop Jazz & Soul Session",
    categoryName: "Music",
    description:
      "A sunset concert with jazz ensembles, neo-soul vocals, and a relaxed rooftop atmosphere overlooking the city skyline.",
    location: "Gemmayze Rooftop Stage",
    eventDate: daysFromNow(20, 20, 30),
    status: "upcoming",
    budget: 9100,
    capacityLimit: 220,
    imageUrl:
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "maya@eventsphere.demo",
    tags: ["Live Music", "Rooftop", "Evening"],
    ticketTypes: [
      { typeName: "Standing", price: 30, quota: 120, soldCount: 76 },
      { typeName: "Seated", price: 45, quota: 70, soldCount: 39 },
      { typeName: "Backstage Lounge", price: 95, quota: 30, soldCount: 8 },
    ],
  },
  {
    eventName: "Full-Stack Sprint Bootcamp",
    categoryName: "Workshop",
    description:
      "A hands-on student-friendly workshop covering frontend, backend, databases, testing, and deployment basics in one day.",
    location: "Beirut Innovation Hub",
    eventDate: daysFromNow(22, 9, 0),
    status: "upcoming",
    budget: 3000,
    capacityLimit: 120,
    imageUrl:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "omar@eventsphere.demo",
    tags: ["MERN", "Coding", "Bootcamp"],
    ticketTypes: [
      { typeName: "General", price: 25, quota: 80, soldCount: 28 },
      { typeName: "VIP", price: 60, quota: 20, soldCount: 7 },
      { typeName: "Team Table", price: 110, quota: 20, soldCount: 3 },
    ],
  },
  {
    eventName: "Inter-University Robotics Challenge",
    categoryName: "University",
    description:
      "Engineering clubs compete with autonomous robots in obstacle, rescue, and speed-round categories with public showcases.",
    location: "AUB Sports Pavilion",
    eventDate: daysFromNow(25, 11, 0),
    status: "upcoming",
    budget: 10500,
    capacityLimit: 400,
    imageUrl:
      "https://images.unsplash.com/photo-1535378917042-10a22c95931a?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "karim@eventsphere.demo",
    tags: ["STEM", "Competition", "Students"],
    ticketTypes: [
      { typeName: "Visitor Pass", price: 8, quota: 280, soldCount: 70 },
      { typeName: "Team Pass", price: 35, quota: 60, soldCount: 14 },
      { typeName: "Faculty Access", price: 0, quota: 60, soldCount: 17 },
    ],
  },
  {
    eventName: "Founders Breakfast Networking Club",
    categoryName: "Networking",
    description:
      "A curated breakfast for entrepreneurs, operators, and investors to swap intros, learnings, and partnership opportunities.",
    location: "Achrafieh House Hotel",
    eventDate: daysFromNow(27, 8, 30),
    status: "upcoming",
    budget: 2400,
    capacityLimit: 75,
    imageUrl:
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "omar@eventsphere.demo",
    tags: ["Breakfast", "Community", "Founders"],
    ticketTypes: [
      { typeName: "Community Seat", price: 22, quota: 50, soldCount: 21 },
      { typeName: "Investor Circle", price: 65, quota: 15, soldCount: 6 },
      { typeName: "Partner Table", price: 140, quota: 10, soldCount: 2 },
    ],
  },
  {
    eventName: "Spring Street Basketball Finals",
    categoryName: "Sports",
    description:
      "The final day of a city-wide 3x3 tournament with DJs, courtside hosts, skills contests, and sponsor giveaways.",
    location: "Hamra Outdoor Court",
    eventDate: daysFromNow(29, 17, 0),
    status: "upcoming",
    budget: 7200,
    capacityLimit: 500,
    imageUrl:
      "https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "maya@eventsphere.demo",
    tags: ["Tournament", "Urban Sports", "Outdoor"],
    ticketTypes: [
      { typeName: "Bleacher", price: 10, quota: 320, soldCount: 132 },
      { typeName: "Courtside", price: 28, quota: 140, soldCount: 51 },
      { typeName: "VIP Box", price: 70, quota: 40, soldCount: 11 },
    ],
  },
  {
    eventName: "Contemporary Voices Art Exhibition",
    categoryName: "Art Exhibition",
    description:
      "A gallery exhibition showcasing mixed-media works by emerging Lebanese and regional artists, with curator-led tours.",
    location: "Mar Mikhael Art House",
    eventDate: daysFromNow(31, 18, 0),
    status: "upcoming",
    budget: 6100,
    capacityLimit: 160,
    imageUrl:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "maya@eventsphere.demo",
    tags: ["Gallery", "Creative", "Culture"],
    ticketTypes: [
      { typeName: "Entry Pass", price: 14, quota: 110, soldCount: 37 },
      { typeName: "Preview Night", price: 32, quota: 30, soldCount: 12 },
      { typeName: "Collector Tour", price: 60, quota: 20, soldCount: 4 },
    ],
  },
  {
    eventName: "Product Leaders Roundtable",
    categoryName: "Business",
    description:
      "An invite-style roundtable focused on product ops, experimentation culture, and growth frameworks for scaling teams.",
    location: "Saifi Village Business Center",
    eventDate: daysFromNow(33, 16, 30),
    status: "upcoming",
    budget: 4100,
    capacityLimit: 85,
    imageUrl:
      "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "omar@eventsphere.demo",
    tags: ["Roundtable", "Leadership", "Growth"],
    ticketTypes: [
      { typeName: "Professional", price: 55, quota: 55, soldCount: 24 },
      { typeName: "Executive", price: 95, quota: 20, soldCount: 7 },
      { typeName: "Student Observer", price: 18, quota: 10, soldCount: 3 },
    ],
  },
  {
    eventName: "Creative Coding for Beginners",
    categoryName: "Technology",
    description:
      "A beginner-friendly introduction to creative coding with motion, visuals, and interactive experiments using JavaScript.",
    location: "Jounieh Makers Lab",
    eventDate: daysFromNow(36, 14, 0),
    status: "upcoming",
    budget: 2600,
    capacityLimit: 70,
    imageUrl:
      "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "karim@eventsphere.demo",
    tags: ["JavaScript", "Beginners", "Creative Tech"],
    ticketTypes: [
      { typeName: "General Seat", price: 20, quota: 50, soldCount: 19 },
      { typeName: "Mentored Lab", price: 45, quota: 20, soldCount: 8 },
    ],
  },
  {
    eventName: "Green Cities Sustainability Forum",
    categoryName: "Conference",
    description:
      "Policy leaders, urban planners, and environmental startups come together to discuss sustainability, transport, and resilient cities.",
    location: "Le Royal Hall, Dbayeh",
    eventDate: daysFromNow(40, 9, 0),
    status: "upcoming",
    budget: 16000,
    capacityLimit: 480,
    imageUrl:
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "maya@eventsphere.demo",
    tags: ["Sustainability", "Policy", "Innovation"],
    ticketTypes: [
      { typeName: "Delegate", price: 58, quota: 260, soldCount: 74 },
      { typeName: "Policy Track", price: 110, quota: 120, soldCount: 22 },
      { typeName: "Student Pass", price: 18, quota: 100, soldCount: 27 },
    ],
  },
  {
    eventName: "Graduation Gala Night",
    categoryName: "University",
    description:
      "An elegant end-of-year celebration with live entertainment, awards, photo moments, and a formal dinner experience.",
    location: "Casino du Liban Ballroom",
    eventDate: daysFromNow(44, 20, 0),
    status: "upcoming",
    budget: 22000,
    capacityLimit: 650,
    imageUrl:
      "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "karim@eventsphere.demo",
    tags: ["Celebration", "Formal", "Students"],
    ticketTypes: [
      { typeName: "Graduate Ticket", price: 35, quota: 280, soldCount: 101 },
      { typeName: "Guest Ticket", price: 50, quota: 280, soldCount: 87 },
      { typeName: "VIP Table", price: 240, quota: 90, soldCount: 18 },
    ],
  },
  {
    eventName: "Summer Tech Career Expo",
    categoryName: "Career",
    description:
      "A larger-format hiring event focused on software, product, design, and analytics roles across startups and enterprise teams.",
    location: "Seaside Arena, Beirut",
    eventDate: daysFromNow(48, 10, 0),
    status: "upcoming",
    budget: 14000,
    capacityLimit: 700,
    imageUrl:
      "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "omar@eventsphere.demo",
    tags: ["Hiring", "Tech", "Expo"],
    ticketTypes: [
      { typeName: "Visitor", price: 5, quota: 500, soldCount: 184 },
      { typeName: "Priority Access", price: 25, quota: 130, soldCount: 31 },
      { typeName: "Company Booth", price: 260, quota: 70, soldCount: 14 },
    ],
  },
  {
    eventName: "City Beats Open Air Festival",
    categoryName: "Music",
    description:
      "An all-day open-air lineup mixing indie pop, Arabic fusion, food stalls, visual art installations, and sunset sets.",
    location: "Byblos Harbor",
    eventDate: daysFromNow(52, 15, 0),
    status: "upcoming",
    budget: 27000,
    capacityLimit: 1200,
    imageUrl:
      "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "maya@eventsphere.demo",
    featured: true,
    tags: ["Festival", "Live Music", "Summer"],
    ticketTypes: [
      { typeName: "General Admission", price: 42, quota: 700, soldCount: 290 },
      { typeName: "Golden Circle", price: 85, quota: 320, soldCount: 117 },
      { typeName: "VIP Terrace", price: 160, quota: 180, soldCount: 49 },
    ],
  },
  {
    eventName: "Neighborhood Makers Market",
    categoryName: "Food Festival",
    description:
      "A local market with handmade products, specialty coffee, bakery pop-ups, and mini creative workshops for families.",
    location: "Batroun Old Souk",
    eventDate: daysFromNow(55, 12, 0),
    status: "upcoming",
    budget: 5100,
    capacityLimit: 300,
    imageUrl:
      "https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "maya@eventsphere.demo",
    tags: ["Makers", "Local", "Family"],
    ticketTypes: [
      { typeName: "Entry", price: 6, quota: 220, soldCount: 59 },
      { typeName: "Workshop Bundle", price: 28, quota: 60, soldCount: 11 },
      { typeName: "Vendor Partner", price: 90, quota: 20, soldCount: 6 },
    ],
  },
  {
    eventName: "Leadership in AI Executive Briefing",
    categoryName: "Technology",
    description:
      "A sharp half-day briefing for executives exploring AI adoption, governance, practical use cases, and team readiness.",
    location: "Phoenicia Conference Suites",
    eventDate: daysFromNow(58, 9, 30),
    status: "upcoming",
    budget: 13000,
    capacityLimit: 180,
    imageUrl:
      "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "omar@eventsphere.demo",
    tags: ["AI", "Executives", "Strategy"],
    ticketTypes: [
      { typeName: "Briefing Pass", price: 120, quota: 110, soldCount: 28 },
      { typeName: "VIP Roundtable", price: 220, quota: 40, soldCount: 11 },
      { typeName: "Team Bundle", price: 420, quota: 30, soldCount: 5 },
    ],
  },
  {
    eventName: "Harbor Charity Dinner",
    categoryName: "Charity",
    description:
      "A formal dinner supporting youth education initiatives, featuring a live auction, artist performance, and impact storytelling.",
    location: "Zaitunay Bay Pavilion",
    eventDate: daysFromNow(63, 20, 0),
    status: "upcoming",
    budget: 19000,
    capacityLimit: 280,
    imageUrl:
      "https://images.unsplash.com/photo-1469371670807-013ccf25f16a?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "maya@eventsphere.demo",
    tags: ["Fundraising", "Dinner", "Impact"],
    ticketTypes: [
      { typeName: "Individual Seat", price: 95, quota: 150, soldCount: 37 },
      { typeName: "Sponsor Table", price: 900, quota: 25, soldCount: 8 },
      { typeName: "Patron Ticket", price: 180, quota: 30, soldCount: 10 },
    ],
  },
  {
    eventName: "Creative Economy Networking Mixer",
    categoryName: "Networking",
    description:
      "A high-energy after-hours mixer bringing together media people, designers, founders, and culture operators for meaningful intros.",
    location: "Monot Loft",
    eventDate: daysFromNow(67, 19, 30),
    status: "upcoming",
    budget: 3000,
    capacityLimit: 140,
    imageUrl:
      "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "maya@eventsphere.demo",
    tags: ["Mixer", "Creative", "Community"],
    ticketTypes: [
      { typeName: "Entry Pass", price: 18, quota: 100, soldCount: 29 },
      { typeName: "Hosted Table", price: 85, quota: 25, soldCount: 6 },
      { typeName: "Partner Access", price: 45, quota: 15, soldCount: 5 },
    ],
  },
  {
    eventName: "Autumn Business Growth Forum",
    categoryName: "Business",
    description:
      "A practical business forum with talks on go-to-market, operations, finance, and scaling healthy cross-functional teams.",
    location: "Radisson Blu Verdun",
    eventDate: daysFromNow(72, 9, 0),
    status: "upcoming",
    budget: 15000,
    capacityLimit: 360,
    imageUrl:
      "https://images.unsplash.com/photo-1515169067868-5387ec356754?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "omar@eventsphere.demo",
    tags: ["Growth", "Operations", "Forum"],
    ticketTypes: [
      { typeName: "Standard", price: 48, quota: 220, soldCount: 61 },
      { typeName: "Business Plus", price: 92, quota: 100, soldCount: 23 },
      { typeName: "Founder Bundle", price: 165, quota: 40, soldCount: 8 },
    ],
  },
  {
    eventName: "City Marathon Fan Zone",
    categoryName: "Sports",
    description:
      "A fan experience beside the city marathon route with live screens, stretch stations, hydration, and recovery activities.",
    location: "Martyrs' Square",
    eventDate: daysFromNow(76, 7, 30),
    status: "upcoming",
    budget: 6800,
    capacityLimit: 600,
    imageUrl:
      "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "karim@eventsphere.demo",
    tags: ["Running", "City Event", "Outdoor"],
    ticketTypes: [
      { typeName: "Fan Zone Pass", price: 9, quota: 380, soldCount: 92 },
      { typeName: "Recovery Access", price: 20, quota: 160, soldCount: 31 },
      { typeName: "Family Pack", price: 28, quota: 60, soldCount: 7 },
    ],
  },
  {
    eventName: "Past Product Meetup: Metrics That Matter",
    categoryName: "Networking",
    description:
      "A completed meetup focused on product analytics, experimentation, and the difference between noise and actionable insight.",
    location: "Berytech, Mar Roukoz",
    eventDate: daysFromNow(-8, 18, 0),
    status: "completed",
    budget: 1900,
    capacityLimit: 95,
    imageUrl:
      "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "omar@eventsphere.demo",
    tags: ["Analytics", "Meetup", "Past Event"],
    ticketTypes: [
      { typeName: "General", price: 15, quota: 70, soldCount: 54 },
      { typeName: "Mentor Session", price: 35, quota: 25, soldCount: 16 },
    ],
  },
  {
    eventName: "Cancelled Outdoor Cinema Night",
    categoryName: "University",
    description:
      "An outdoor student cinema night originally planned on campus, later cancelled due to venue maintenance and weather risk.",
    location: "NDU Green Lawn",
    eventDate: daysFromNow(12, 20, 0),
    status: "cancelled",
    budget: 1700,
    capacityLimit: 140,
    imageUrl:
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1400&q=80",
    organizerEmail: "karim@eventsphere.demo",
    tags: ["Campus", "Cinema", "Cancelled"],
    ticketTypes: [
      { typeName: "Open Seating", price: 5, quota: 110, soldCount: 18 },
      { typeName: "Bean Bag", price: 12, quota: 30, soldCount: 5 },
    ],
  },
];

const buildSchedule = (eventDate) => [
  {
    title: "Doors Open",
    description: "Guest check-in, registration support, and welcome music.",
    startTime: new Date(eventDate.getTime() - 1000 * 60 * 45),
    endTime: new Date(eventDate.getTime() - 1000 * 60 * 15),
  },
  {
    title: "Main Program",
    description: "Featured content block or headline experience for the event.",
    startTime: eventDate,
    endTime: new Date(eventDate.getTime() + 1000 * 60 * 90),
  },
  {
    title: "Networking & Wrap-Up",
    description: "Closing segment, photos, and informal networking or cooldown.",
    startTime: new Date(eventDate.getTime() + 1000 * 60 * 90),
    endTime: new Date(eventDate.getTime() + 1000 * 60 * 140),
  },
];

const upsertBy = async (Model, filter, update) =>
  Model.findOneAndUpdate(filter, update, {
    new: true,
    upsert: true,
    setDefaultsOnInsert: true,
  });

const seed = async () => {
  await connectDB();

  if (shouldReset) {
    await Promise.all([
      User.deleteMany(),
      OrganizerProfile.deleteMany(),
      EventCategory.deleteMany(),
      Event.deleteMany(),
      TicketType.deleteMany(),
      Ticket.deleteMany(),
      QRCode.deleteMany(),
      ScheduleActivity.deleteMany(),
      Notification.deleteMany(),
      UserNotification.deleteMany(),
      Feedback.deleteMany(),
      Attendance.deleteMany(),
      StaffAssignment.deleteMany(),
      Vendor.deleteMany(),
      Favorite.deleteMany(),
      EmailLog.deleteMany(),
      PromoCode.deleteMany(),
    ]);
    console.log("Seed reset enabled: cleared sample collections before reseeding.");
  }

  const passwordHash = await bcrypt.hash("Password123!", 10);

  const users = [];
  for (const userSeed of [
    {
      firstName: "Admin",
      lastName: "Reviewer",
      email: "admin@eventsphere.demo",
      passwordHash,
      phoneNumber: "+96170000000",
      role: "admin",
    },
    {
      firstName: "Amina",
      lastName: "Guest",
      email: "amina@eventsphere.demo",
      passwordHash,
      phoneNumber: "+96170000001",
      role: "attendee",
    },
    {
      firstName: "Omar",
      lastName: "Manager",
      email: "omar@eventsphere.demo",
      passwordHash,
      phoneNumber: "+96170000002",
      role: "organization",
    },
    {
      firstName: "Lina",
      lastName: "Host",
      email: "lina@eventsphere.demo",
      passwordHash,
      phoneNumber: "+96170000003",
      role: "host",
    },
    {
      firstName: "Maya",
      lastName: "Culture",
      email: "maya@eventsphere.demo",
      passwordHash,
      phoneNumber: "+96170000004",
      role: "organization",
    },
    {
      firstName: "Karim",
      lastName: "Campus",
      email: "karim@eventsphere.demo",
      passwordHash,
      phoneNumber: "+96170000005",
      role: "organization",
    },
    {
      firstName: "Rana",
      lastName: "Attendee",
      email: "rana@eventsphere.demo",
      passwordHash,
      phoneNumber: "+96170000006",
      role: "attendee",
    },
  ]) {
    const user = await upsertBy(
      User,
      { email: userSeed.email },
      {
        $set: {
          firstName: userSeed.firstName,
          lastName: userSeed.lastName,
          phoneNumber: userSeed.phoneNumber,
          role: userSeed.role,
        },
        $setOnInsert: {
          passwordHash: userSeed.passwordHash,
        },
      }
    );
    users.push(user);
  }

  const userByEmail = Object.fromEntries(users.map((user) => [user.email, user]));

  for (const profileSeed of [
    {
      userId: userByEmail["omar@eventsphere.demo"]._id,
      organizationName: "Campus Events Club",
      contactNumber: "+96170000002",
      verificationStatus: "approved",
      contactEmail: "omar@eventsphere.demo",
    },
    {
      userId: userByEmail["maya@eventsphere.demo"]._id,
      organizationName: "Culture Collective Beirut",
      contactNumber: "+96170000004",
      verificationStatus: "approved",
      contactEmail: "maya@eventsphere.demo",
    },
    {
      userId: userByEmail["karim@eventsphere.demo"]._id,
      organizationName: "University Experience Network",
      contactNumber: "+96170000005",
      verificationStatus: "approved",
      contactEmail: "karim@eventsphere.demo",
    },
  ]) {
    await upsertBy(
      OrganizerProfile,
      { userId: profileSeed.userId },
      {
        $set: {
          organizationName: profileSeed.organizationName,
          contactNumber: profileSeed.contactNumber,
          contactEmail: profileSeed.contactEmail,
          verificationStatus: profileSeed.verificationStatus,
        },
      }
    );
  }

  const categoryNames = [
    "Workshop",
    "Conference",
    "Music",
    "Sports",
    "Technology",
    "Career",
    "University",
    "Food Festival",
    "Art Exhibition",
    "Networking",
    "Charity",
    "Business",
  ];

  const categories = [];
  for (const categoryName of categoryNames) {
    categories.push(await upsertBy(EventCategory, { categoryName }, { $set: { categoryName } }));
  }
  const categoryByName = Object.fromEntries(categories.map((category) => [category.categoryName, category]));

  const createdEvents = [];
  const createdTicketTypes = [];

  for (const definition of eventDefinitions) {
    const event = await upsertBy(
      Event,
      { eventName: definition.eventName },
      {
        $set: {
          organizerId: userByEmail[definition.organizerEmail]._id,
          categoryId: categoryByName[definition.categoryName]._id,
          description: definition.description,
          location: definition.location,
          eventDate: definition.eventDate,
          status: definition.status,
          budget: definition.budget,
          capacityLimit: definition.capacityLimit,
          imageUrl: definition.imageUrl || createPosterDataUrl({
            title: definition.eventName,
            categoryName: definition.categoryName,
            location: definition.location,
          }),
          tags: definition.tags,
          featured: definition.featured || false,
        },
        $setOnInsert: {
          eventName: definition.eventName,
        },
      }
    );

    const ticketTypes = [];
    for (const ticketType of definition.ticketTypes) {
      ticketTypes.push(
        await upsertBy(
          TicketType,
          { eventId: event._id, typeName: ticketType.typeName },
          {
            $set: {
              price: ticketType.price,
              quota: ticketType.quota,
              soldCount: ticketType.soldCount,
            },
            $setOnInsert: {
              eventId: event._id,
              typeName: ticketType.typeName,
            },
          }
        )
      );
    }

    for (const activity of buildSchedule(definition.eventDate)) {
      await upsertBy(
        ScheduleActivity,
        { eventId: event._id, title: activity.title },
        { $set: { ...activity } }
      );
    }

    for (const vendorSeed of [
      {
        vendorName: "Pulse Catering",
        serviceProvided: "Catering & refreshments",
        contactInfo: "pulse@example.com",
        status: "confirmed",
      },
      {
        vendorName: "StageCraft Studio",
        serviceProvided: "Production & event support",
        contactInfo: "stagecraft@example.com",
        status: "confirmed",
      },
    ]) {
      await upsertBy(
        Vendor,
        { eventId: event._id, vendorName: vendorSeed.vendorName },
        { $set: { eventId: event._id, ...vendorSeed } }
      );
    }

    createdEvents.push(event);
    createdTicketTypes.push(...ticketTypes);
  }

  const eventByName = Object.fromEntries(createdEvents.map((event) => [event.eventName, event]));
  const ticketTypeByKey = Object.fromEntries(
    createdTicketTypes.map((ticketType) => [`${ticketType.eventId}:${ticketType.typeName}`, ticketType])
  );

  for (const assignmentSeed of [
    {
      eventId: eventByName["Future Builders Hack Night"]._id,
      userId: userByEmail["lina@eventsphere.demo"]._id,
      role: "QR Check-In Lead",
      status: "active",
    },
    {
      eventId: eventByName["Women in Product Summit"]._id,
      userId: userByEmail["lina@eventsphere.demo"]._id,
      role: "Floor Operations",
      status: "assigned",
    },
    {
      eventId: eventByName["City Beats Open Air Festival"]._id,
      userId: userByEmail["lina@eventsphere.demo"]._id,
      role: "Entry Control",
      status: "assigned",
    },
  ]) {
    await upsertBy(
      StaffAssignment,
      {
        eventId: assignmentSeed.eventId,
        userId: assignmentSeed.userId,
        role: assignmentSeed.role,
      },
      { $set: assignmentSeed }
    );
  }

  const bookingSeeds = [
    {
      userEmail: "amina@eventsphere.demo",
      eventName: "Future Builders Hack Night",
      ticketTypeName: "Builder Pass",
      count: 2,
      bookingStatus: "confirmed",
      paymentStatus: "paid",
    },
    {
      userEmail: "amina@eventsphere.demo",
      eventName: "Women in Product Summit",
      ticketTypeName: "Standard",
      count: 1,
      bookingStatus: "confirmed",
      paymentStatus: "paid",
    },
    {
      userEmail: "amina@eventsphere.demo",
      eventName: "Past Product Meetup: Metrics That Matter",
      ticketTypeName: "General",
      count: 1,
      bookingStatus: "confirmed",
      paymentStatus: "paid",
      attended: true,
    },
    {
      userEmail: "rana@eventsphere.demo",
      eventName: "Mediterranean Food Street Festival",
      ticketTypeName: "Weekend Pass",
      count: 2,
      bookingStatus: "confirmed",
      paymentStatus: "paid",
    },
    {
      userEmail: "rana@eventsphere.demo",
      eventName: "Cancelled Outdoor Cinema Night",
      ticketTypeName: "Open Seating",
      count: 1,
      bookingStatus: "cancelled",
      paymentStatus: "refunded",
    },
    // Demo: pending ticket for admin approval flow
    {
      userEmail: "rana@eventsphere.demo",
      eventName: "Design Systems Masterclass",
      ticketTypeName: "Workshop Seat",
      count: 1,
      bookingStatus: "pendingApproval",
      paymentStatus: "paid",
    },
    // Demo: confirmed unscanned ticket for host QR check-in flow
    {
      userEmail: "rana@eventsphere.demo",
      eventName: "Future Builders Hack Night",
      ticketTypeName: "General",
      count: 1,
      bookingStatus: "confirmed",
      paymentStatus: "paid",
    },
  ];

  const allTickets = [];

  for (const booking of bookingSeeds) {
    const event = eventByName[booking.eventName];
    const ticketType = ticketTypeByKey[`${event._id}:${booking.ticketTypeName}`];
    const bookingReference = `BK-${new Date().getFullYear()}-${uuidv4().slice(0, 8).toUpperCase()}`;
    const existingTickets = await Ticket.find({
      userId: userByEmail[booking.userEmail]._id,
      ticketTypeId: ticketType._id,
      eventId: event._id,
      bookingStatus: booking.bookingStatus,
      paymentStatus: booking.paymentStatus,
    }).limit(booking.count);

    for (let index = 0; index < booking.count; index += 1) {
      let ticket = existingTickets[index];
      if (!ticket) {
        ticket = await Ticket.create({
          userId: userByEmail[booking.userEmail]._id,
          ticketTypeId: ticketType._id,
          eventId: event._id,
          amountPaid: ticketType.price,
          paymentStatus: booking.paymentStatus,
          bookingStatus: booking.bookingStatus,
          bookingReference,
          purchaseDate: new Date(event.eventDate.getTime() - 1000 * 60 * 60 * 24 * 3),
        });
      } else {
        ticket.amountPaid = ticketType.price;
        ticket.paymentStatus = booking.paymentStatus;
        ticket.bookingStatus = booking.bookingStatus;
        ticket.purchaseDate = new Date(event.eventDate.getTime() - 1000 * 60 * 60 * 24 * 3);
        await ticket.save();
      }

      const qrCode = await upsertBy(
        QRCode,
        { ticketId: ticket._id },
        {
          $set: {
            qrData: `EMS:${event._id}:${ticket._id}:${uuidv4()}`,
            isUsed: Boolean(booking.attended),
          },
          $setOnInsert: { ticketId: ticket._id },
        }
      );

      if (booking.attended) {
        await upsertBy(
          Attendance,
          { ticketId: ticket._id },
          {
            $set: {
              qrCodeId: qrCode._id,
              eventId: event._id,
              scannedBy: userByEmail["lina@eventsphere.demo"]._id,
              checkInTime: new Date(event.eventDate.getTime() + 1000 * 60 * 15),
              status: "checked_in",
            },
            $setOnInsert: { ticketId: ticket._id },
          }
        );
      }

      allTickets.push(ticket);
    }
  }

  for (const feedbackSeed of [
    {
      userId: userByEmail["amina@eventsphere.demo"]._id,
      eventId: eventByName["Past Product Meetup: Metrics That Matter"]._id,
      rating: 5,
      comment: "Excellent speakers and a very practical discussion about product metrics.",
      submittedAt: new Date(),
    },
    {
      userId: userByEmail["rana@eventsphere.demo"]._id,
      eventId: eventByName["Past Product Meetup: Metrics That Matter"]._id,
      rating: 4,
      comment: "Great atmosphere and useful takeaways, especially for early-career PMs.",
      submittedAt: new Date(),
    },
  ]) {
    await upsertBy(
      Feedback,
      { userId: feedbackSeed.userId, eventId: feedbackSeed.eventId },
      { $set: feedbackSeed }
    );
  }

  const notifications = [];
  for (const notificationSeed of [
    {
      eventId: eventByName["Future Builders Hack Night"]._id,
      message: "Hack Night check-in opens at 6:15 PM. Bring your charged laptop and QR ticket.",
      createdBy: userByEmail["omar@eventsphere.demo"]._id,
    },
    {
      eventId: eventByName["Women in Product Summit"]._id,
      message: "The keynote schedule has been updated and networking tables are now open for booking.",
      createdBy: userByEmail["omar@eventsphere.demo"]._id,
    },
    {
      eventId: eventByName["Mediterranean Food Street Festival"]._id,
      message: "Weekend pass holders can now access the updated vendor map and family activity guide.",
      createdBy: userByEmail["maya@eventsphere.demo"]._id,
    },
  ]) {
    notifications.push(
      await upsertBy(
        Notification,
        { eventId: notificationSeed.eventId, message: notificationSeed.message },
        { $set: notificationSeed }
      )
    );
  }

  for (const userNotificationSeed of [
    {
      userId: userByEmail["amina@eventsphere.demo"]._id,
      notificationId: notifications[0]._id,
      isRead: false,
    },
    {
      userId: userByEmail["amina@eventsphere.demo"]._id,
      notificationId: notifications[1]._id,
      isRead: true,
    },
    {
      userId: userByEmail["rana@eventsphere.demo"]._id,
      notificationId: notifications[2]._id,
      isRead: false,
    },
  ]) {
    await upsertBy(
      UserNotification,
      {
        userId: userNotificationSeed.userId,
        notificationId: userNotificationSeed.notificationId,
      },
      { $set: userNotificationSeed }
    );
  }

  for (const favoriteSeed of [
    {
      userId: userByEmail["amina@eventsphere.demo"]._id,
      eventId: eventByName["City Beats Open Air Festival"]._id,
    },
    {
      userId: userByEmail["amina@eventsphere.demo"]._id,
      eventId: eventByName["Women in Product Summit"]._id,
    },
    {
      userId: userByEmail["rana@eventsphere.demo"]._id,
      eventId: eventByName["Mediterranean Food Street Festival"]._id,
    },
  ]) {
    await upsertBy(
      Favorite,
      { userId: favoriteSeed.userId, eventId: favoriteSeed.eventId },
      { $set: favoriteSeed }
    );
  }

  for (const emailLogSeed of [
    {
      to: "amina@eventsphere.demo",
      subject: "Your EventSphere booking is confirmed — Future Builders Hack Night",
      category: "booking_confirmation",
      relatedUserId: userByEmail["amina@eventsphere.demo"]._id,
      relatedEventId: eventByName["Future Builders Hack Night"]._id,
      html: `
        <h1>Booking Confirmed</h1>
        <p>Hello Amina,</p>
        <p>Your Builder Pass booking for <strong>Future Builders Hack Night</strong> is confirmed.</p>
        <p>Bring your QR code for smooth entry at the venue.</p>
      `,
    },
    {
      to: "omar@eventsphere.demo",
      subject: "Your organizer profile has been approved",
      category: "organizer_profile",
      relatedUserId: userByEmail["omar@eventsphere.demo"]._id,
      html: `
        <h1>Organizer Profile Approved</h1>
        <p>Your Campus Events Club profile is now active.</p>
        <p>You can create events, assign staff, and access organizer analytics.</p>
      `,
    },
    {
      to: "rana@eventsphere.demo",
      subject: "Schedule update for Mediterranean Food Street Festival",
      category: "notification",
      relatedUserId: userByEmail["rana@eventsphere.demo"]._id,
      relatedEventId: eventByName["Mediterranean Food Street Festival"]._id,
      html: `
        <h1>Festival Update</h1>
        <p>The vendor map and family activity guide are now live.</p>
        <p>Open EventSphere to view the latest details before arrival.</p>
      `,
    },
  ]) {
    await upsertBy(
      EmailLog,
      { to: emailLogSeed.to, subject: emailLogSeed.subject },
      { $set: emailLogSeed }
    );
  }

  // Seed promo codes
  await upsertBy(
    PromoCode,
    { code: "helen10" },
    { $set: { code: "helen10", discountPercent: 10, isActive: true } }
  );

  console.log(
    `Seed data ready (${shouldReset ? "reset" : "safe"}): ${createdEvents.length} events, ${createdTicketTypes.length} ticket types, ${allTickets.length} sample tickets`
  );
  process.exit(0);
};

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
