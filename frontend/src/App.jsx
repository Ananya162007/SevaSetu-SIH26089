import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
  ShieldCheck,
  CheckCircle2,
  Clock3,
  MapPin,
  Star,
  Wrench,
  Zap,
  Paintbrush,
  Hammer,
  Wind,
  Sparkles,
  Droplets,
  Home,
  Users,
  HeartHandshake,
  BadgeCheck,
  Search,
  Headphones,
  CalendarCheck,
  ClipboardList,
  ChevronRight,
  Quote,
  UserRound,
  BriefcaseBusiness,
} from "lucide-react";

import "./App.css";
import AuthModal from "./AuthModal";
import CustomerDashboard from "./CustomerDashboard";
import WorkerDashboard from "./WorkerDashboard";
import AdminDashboard from "./AdminDashboard";

const services = [
  {
    name: "Plumbing",
    description: "Leaks, pipes and bathroom repairs",
    icon: Droplets,
    color: "blue",
  },
  {
    name: "Electrical",
    description: "Wiring, repairs and installations",
    icon: Zap,
    color: "amber",
  },
  {
    name: "Cleaning",
    description: "Reliable home cleaning services",
    icon: Sparkles,
    color: "purple",
  },
  {
    name: "Painting",
    description: "Give your walls a fresh look",
    icon: Paintbrush,
    color: "pink",
  },
  {
    name: "Carpentry",
    description: "Furniture and woodwork solutions",
    icon: Hammer,
    color: "orange",
  },
  {
    name: "AC Repair",
    description: "Cooling and appliance maintenance",
    icon: Wind,
    color: "cyan",
  },
];

const features = [
  {
    icon: ShieldCheck,
    title: "Verified Professionals",
    description:
      "Connect with workers whose profiles are reviewed and verified.",
  },
  {
    icon: Sparkles,
    title: "AI-Powered Matching",
    description:
      "Smart service recommendations help connect you with suitable workers.",
  },
  {
    icon: Clock3,
    title: "Convenient Booking",
    description:
      "Request services and manage bookings from one simple platform.",
  },
  {
    icon: HeartHandshake,
    title: "Community First",
    description:
      "Support local professionals and strengthen your community.",
  },
];

function Navbar({ openAuth }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="navbar">
      <a href="#home" className="brand">
        <div className="brand-icon">
          <Home size={22} strokeWidth={2.5} />
        </div>

        <div>
          <span className="brand-name">SevaSetu</span>
          <span className="brand-tagline">Connecting Communities</span>
        </div>
      </a>

      <nav className={menuOpen ? "nav-links nav-open" : "nav-links"}>
        <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
        <a href="#services" onClick={() => setMenuOpen(false)}>Services</a>
        <a href="#about" onClick={() => setMenuOpen(false)}>About Us</a>
        <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How It Works</a>
        <a href="#portals" onClick={() => setMenuOpen(false)}>Portals</a>
      </nav>

      <div className="nav-actions">
        <button
          className="nav-login"
          onClick={() => openAuth("customer")}
        >
          Login
        </button>

        <button
          className="nav-button"
          onClick={() => openAuth("customer")}
        >
          Get Started <ArrowUpRight size={16} />
        </button>
      </div>

      <button
        className="mobile-menu"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
      >
        {menuOpen ? <X /> : <Menu />}
      </button>
    </header>
  );
}

function HeroIllustration() {
  return (
    <div className="hero-visual">
      <div className="visual-glow" />

      <div className="visual-circle circle-one" />
      <div className="visual-circle circle-two" />

      <div className="home-window">
        <div className="window-top">
          <span />
          <span />
          <span />
        </div>

        <div className="window-content">
          <div className="window-sun" />
          <div className="window-building building-one" />
          <div className="window-building building-two" />
          <div className="window-plant">✦</div>
        </div>
      </div>

      <div className="sofa">
        <div className="sofa-back" />
        <div className="sofa-seat" />
        <div className="sofa-arm left-arm" />
        <div className="sofa-arm right-arm" />
        <div className="sofa-cushion" />
        <div className="sofa-leg left-leg" />
        <div className="sofa-leg right-leg" />
      </div>

      <div className="customer-person">
        <div className="customer-hair" />
        <div className="customer-head">
          <div className="person-eye eye-left" />
          <div className="person-eye eye-right" />
          <div className="person-smile" />
        </div>
        <div className="customer-body">
          <div className="customer-arm" />
        </div>
        <div className="customer-hand" />
      </div>

      <div className="worker-person">
        <div className="worker-head">
          <div className="worker-hair" />
          <div className="worker-face">
            <div className="person-eye eye-left" />
            <div className="person-eye eye-right" />
            <div className="person-smile" />
          </div>
        </div>

        <div className="worker-neck" />

        <div className="worker-body">
          <div className="worker-shirt-logo">S</div>
          <div className="worker-pocket" />
        </div>

        <div className="worker-arm worker-arm-left" />
        <div className="worker-arm worker-arm-right" />
        <div className="worker-hand" />
        <div className="worker-pants" />
      </div>

      <div className="toolbox">
        <Wrench size={23} />
        <span>Professional service</span>
      </div>

      <div className="floating-card verified-card">
        <div className="floating-icon verified-icon">
          <ShieldCheck size={20} />
        </div>

        <div>
          <strong>Verified Worker</strong>
          <span>Trusted professional</span>
        </div>

        <CheckCircle2 className="floating-check" size={18} />
      </div>

      <div className="floating-card matching-card">
        <div className="matching-icon">
          <Sparkles size={19} />
        </div>

        <div>
          <strong>Smart Matching</strong>
          <span>AI-powered connection</span>
        </div>
      </div>
    </div>
  );
}

function BookingCard() {
  const [service, setService] = useState("Plumbing");
  const [location, setLocation] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    alert(
      `Your ${service} service request is ready. Please log in to continue.`
    );
  }

  return (
    <div className="booking-card">
      <div className="booking-heading">
        <div>
          <span className="booking-eyebrow">QUICK REQUEST</span>
          <h3>What do you need help with?</h3>
          <p>Find the right professional for your needs.</p>
        </div>

        <div className="booking-heading-icon">
          <ClipboardList size={23} />
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <label htmlFor="service">Select a service</label>

        <div className="input-wrap">
          <Wrench size={17} />

          <select
            id="service"
            value={service}
            onChange={(event) => setService(event.target.value)}
          >
            {services.map((item) => (
              <option key={item.name}>{item.name}</option>
            ))}
          </select>
        </div>

        <label htmlFor="location">Your location</label>

        <div className="input-wrap">
          <MapPin size={17} />

          <input
            id="location"
            type="text"
            placeholder="Enter your area or city"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            required
          />
        </div>

        <button type="submit" className="booking-submit">
          Find a Professional <ArrowRight size={18} />
        </button>
      </form>

      <div className="booking-footer">
        <ShieldCheck size={15} />
        <span>Safe, simple and reliable service requests</span>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="hero-section" id="home">
      <div className="hero-background-shape shape-one" />
      <div className="hero-background-shape shape-two" />

      <div className="hero-container">
        <div className="hero-copy">
          <div className="hero-badge">
            <span className="badge-dot" />
            YOUR COMMUNITY, CONNECTED
          </div>

          <h1>
            Reliable Help.
            <br />
            <span>Right Around</span>
            <br />
            The Corner.
          </h1>

          <p className="hero-description">
            SevaSetu brings communities and skilled local professionals
            together. Find trusted help for your everyday needs,
            all in one place.
          </p>

          <div className="hero-buttons">
            <a href="#services" className="hero-primary-button">
              Explore Services <ArrowRight size={18} />
            </a>

            <a href="#how-it-works" className="hero-secondary-button">
              How It Works <span>↗</span>
            </a>
          </div>

          <div className="hero-trust">
            <div className="trust-avatars">
              <span>U</span>
              <span>W</span>
              <span>+</span>
            </div>

            <div>
              <div className="trust-stars">
                <Star size={14} fill="currentColor" />
                <Star size={14} fill="currentColor" />
                <Star size={14} fill="currentColor" />
                <Star size={14} fill="currentColor" />
                <Star size={14} fill="currentColor" />
              </div>

              <p>Built around community trust</p>
            </div>
          </div>
        </div>

        <HeroIllustration />
        <BookingCard />
      </div>

      <div className="hero-bottom">
        <div className="hero-bottom-item">
          <ShieldCheck size={19} />
          <span>Trusted Professionals</span>
        </div>

        <div className="hero-bottom-item">
          <Sparkles size={19} />
          <span>Intelligent Matching</span>
        </div>

        <div className="hero-bottom-item">
          <HeartHandshake size={19} />
          <span>Community Driven</span>
        </div>

        <div className="hero-bottom-item">
          <Clock3 size={19} />
          <span>Convenient Booking</span>
        </div>
      </div>
    </section>
  );
}

function SectionHeading({ eyebrow, title, highlight, description }) {
  return (
    <div className="section-heading">
      <span className="section-eyebrow">{eyebrow}</span>

      <h2>
        {title} <span>{highlight}</span>
      </h2>

      <p>{description}</p>
    </div>
  );
}

function Services() {
  const scrollToPortals = (event) => {
    event.preventDefault();

    const portalsSection = document.getElementById("portals");

    if (portalsSection) {
      portalsSection.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  return (
    <section className="services-section section-padding" id="services">
      <div className="section-container">
        <SectionHeading
          eyebrow="WHAT WE OFFER"
          title="Services for"
          highlight="Everyday Life"
          description="From quick fixes to home improvements, discover reliable local professionals for the services you need."
        />

        <div className="services-grid">
          {services.map((service) => {
            const Icon = service.icon;

            return (
              <a
                href="#portals"
                className="service-card"
                key={service.name}
                onClick={scrollToPortals}
              >
                <div className={`service-icon ${service.color}`}>
                  <Icon size={25} />
                </div>

                <h3>{service.name}</h3>
                <p>{service.description}</p>

                <div className="service-link">
                  Explore service <ArrowUpRight size={17} />
                </div>
              </a>
            );
          })}
        </div>

        <div className="all-services">
          <a href="#portals" onClick={scrollToPortals}>
            Explore all services <ArrowRight size={17} />
          </a>
        </div>
      </div>
    </section>
  );
}

function About() {
  return (
    <section className="about-section section-padding" id="about">
      <div className="section-container">
        <div className="about-layout">
          <div className="about-visual">
            <div className="about-main-card">
              <div className="about-main-icon">
                <HeartHandshake size={43} />
              </div>

              <h3>Stronger Communities</h3>
              <p>Better connections. Better opportunities.</p>
              <div className="about-decoration">SevaSetu</div>
            </div>

            <div className="about-small-card">
              <div className="about-small-icon">
                <BadgeCheck size={22} />
              </div>

              <div>
                <strong>Trust matters</strong>
                <span>Every connection counts</span>
              </div>
            </div>

            <div className="about-dot-pattern" />
          </div>

          <div className="about-copy">
            <span className="section-eyebrow">ABOUT SEVASETU</span>

            <h2>
              Bringing People
              <br />
              <span>And Opportunities</span>
              <br />
              Together.
            </h2>

            <p>
              SevaSetu is a community service platform designed to make
              finding everyday services easier while creating opportunities
              for local skilled workers.
            </p>

            <p>
              By combining convenient digital booking with intelligent
              worker matching, SevaSetu aims to make local services more
              accessible, transparent and community-focused.
            </p>

            <a href="#how-it-works" className="text-link">
              Discover how we work <ArrowRight size={18} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function WhyChooseUs() {
  return (
    <section className="features-section section-padding">
      <div className="section-container">
        <SectionHeading
          eyebrow="THE SEVASETU ADVANTAGE"
          title="A Better Way to"
          highlight="Get Things Done"
          description="We bring technology and community trust together to improve the way local services work."
        />

        <div className="features-grid">
          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <div className="feature-card" key={feature.title}>
                <div className="feature-number">
                  0{index + 1}
                </div>

                <div className="feature-icon">
                  <Icon size={25} />
                </div>

                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      number: "01",
      icon: Search,
      title: "Choose a Service",
      description: "Select the service you need and describe your requirement.",
    },
    {
      number: "02",
      icon: Sparkles,
      title: "Get Matched",
      description: "Our intelligent matching system identifies suitable workers.",
    },
    {
      number: "03",
      icon: CalendarCheck,
      title: "Confirm Your Booking",
      description: "Review the available professional and confirm your request.",
    },
    {
      number: "04",
      icon: CheckCircle2,
      title: "Get It Done",
      description: "Receive the service and share your feedback.",
    },
  ];

  return (
    <section className="steps-section section-padding" id="how-it-works">
      <div className="section-container">
        <SectionHeading
          eyebrow="SIMPLE PROCESS"
          title="How SevaSetu"
          highlight="Works"
          description="Getting the help you need is simple. Just follow four easy steps."
        />

        <div className="steps-grid">
          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <div className="step-card" key={step.number}>
                <div className="step-top">
                  <span>{step.number}</span>

                  <div className="step-icon">
                    <Icon size={26} />
                  </div>
                </div>

                <h3>{step.title}</h3>
                <p>{step.description}</p>

                {index !== steps.length - 1 && (
                  <ChevronRight className="step-arrow" size={22} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Portals({ openAuth }) {
  const portals = [
    {
      title: "Customer Portal",
      subtitle: "Find the help you need",
      description:
        "Discover services, submit requests, track bookings and review your experience.",
      icon: UserRound,
      className: "customer-portal",
      button: "Continue as Customer",
    },
    {
      title: "Worker Portal",
      subtitle: "Grow your opportunities",
      description:
        "Create your professional profile, manage service requests and build your reputation.",
      icon: BriefcaseBusiness,
      className: "worker-portal",
      button: "Continue as Worker",
    },
    {
      title: "Admin Portal",
      subtitle: "Manage the platform",
      description:
        "Oversee platform operations, review worker applications and manage service activity.",
      icon: ShieldCheck,
      className: "admin-portal",
      button: "Admin Login",
    },
  ];

  return (
    <section className="portals-section section-padding" id="portals">
      <div className="section-container">
        <SectionHeading
          eyebrow="YOUR SPACE, YOUR EXPERIENCE"
          title="One Platform."
          highlight="Three Portals."
          description="Choose the portal that matches your role in the SevaSetu community."
        />

        <div className="portals-grid">
          {portals.map((portal) => {
            const Icon = portal.icon;

            return (
              <div
                className={`portal-card ${portal.className}`}
                key={portal.title}
              >
                <div className="portal-icon">
                  <Icon size={29} />
                </div>

                <span className="portal-subtitle">{portal.subtitle}</span>
                <h3>{portal.title}</h3>
                <p>{portal.description}</p>

                <button
                  className="portal-action"
                  onClick={() =>
                    openAuth(
                      portal.title === "Customer Portal"
                        ? "customer"
                        : portal.title === "Worker Portal"
                        ? "worker"
                        : "admin"
                    )
                  }
                >
                  {portal.button} <ArrowRight size={17} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="cta-section">
      <div className="cta-container">
        <div className="cta-decoration cta-decoration-one" />
        <div className="cta-decoration cta-decoration-two" />

        <div className="cta-content">
          <span>LET'S BUILD STRONGER COMMUNITIES</span>

          <h2>
            Good Help Is
            <br />
            Closer Than You Think.
          </h2>

          <p>
            Join SevaSetu and experience a more connected way to access
            local services.
          </p>

          <a href="#portals" className="cta-button">
            Get Started Today <ArrowRight size={18} />
          </a>
        </div>

        <div className="cta-icon">
          <HeartHandshake size={105} strokeWidth={1.2} />
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-brand">
          <a href="#home" className="brand">
            <div className="brand-icon">
              <Home size={22} />
            </div>

            <div>
              <span className="brand-name">SevaSetu</span>
              <span className="brand-tagline">Connecting Communities</span>
            </div>
          </a>

          <p>
            Connecting communities with trusted local professionals
            through a smarter, simpler service experience.
          </p>
        </div>

        <div className="footer-column">
          <h4>Explore</h4>
          <a href="#home">Home</a>
          <a href="#services">Services</a>
          <a href="#about">About Us</a>
          <a href="#how-it-works">How It Works</a>
        </div>

        <div className="footer-column">
          <h4>Portals</h4>
          <a href="#portals">Customer</a>
          <a href="#portals">Worker</a>
          <a href="#portals">Admin</a>
        </div>

        <div className="footer-column">
          <h4>Get in Touch</h4>
          <span><Headphones size={15} /> Support</span>
          <span><MapPin size={15} /> India</span>
          <span><Users size={15} /> Our Community</span>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© 2026 SevaSetu. All rights reserved.</span>
        <span>Made for communities, with care.</span>
      </div>
    </footer>
  );
}

export default function App() {
  const [authRole, setAuthRole] = useState(null);

  const [loggedInUser, setLoggedInUser] = useState(() => {
    const savedUser = localStorage.getItem("sevasetu_user");

    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  function handleAuthSuccess(user) {
    localStorage.setItem("sevasetu_user", JSON.stringify(user));
    setLoggedInUser(user);
    setAuthRole(null);

    alert(`Welcome to SevaSetu, ${user.full_name}!`);
  }

  function handleLogout() {
    localStorage.removeItem("sevasetu_token");
    localStorage.removeItem("sevasetu_user");
    setLoggedInUser(null);
  }

  const role = String(loggedInUser?.role || "").toLowerCase();

  if (role === "customer") {
    return (
      <CustomerDashboard
        user={loggedInUser}
        onLogout={handleLogout}
      />
    );
  }

    if (role === "worker") {
    return (
      <WorkerDashboard
        user={loggedInUser}
        onLogout={handleLogout}
      />
    );
  }

  if (role === "admin") {
    return (
      <AdminDashboard
        user={loggedInUser}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="app">
      <Navbar openAuth={setAuthRole} />

      <main>
        <Hero />
        <Services />
        <About />
        <WhyChooseUs />
        <HowItWorks />
        <Portals openAuth={setAuthRole} />
        <CTA />
      </main>

      <Footer />

      {authRole && (
        <AuthModal
          role={authRole}
          onClose={() => setAuthRole(null)}
          onSuccess={handleAuthSuccess}
        />
      )}
    </div>
  );
}