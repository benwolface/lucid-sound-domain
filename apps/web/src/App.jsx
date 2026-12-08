import { useEffect, useRef, useState } from "react";
import { animate } from "animejs";
import {
  apiJoinWaitlist,
  apiLookupRefCode,
  apiGetArchive,
  apiGetSettings,
} from "./lib/api";
import "./styles.css";

// ── Dev flag — skip the intro so the circle shows immediately ──
const DEV_SKIP_INTRO = false;

const PORTAL_TIME_ZONE = "America/Los_Angeles";
const PORTAL_START_LABEL = "7:00 PM";
const PORTAL_FINAL_ARRIVAL_LABEL = "7:45 PM";
const PORTAL_END_LABEL = "10:30 PM";
const PORTAL_DATE_PENDING_COPY = "next date opening soon";
const UPCOMING_DATE_PENDING_COPY = "more soon";
const PUBLIC_CALENDAR_LOCATION = "Location shared on Partiful";
const CALENDAR_DESCRIPTION =
  "The next portal opens. Arrival details are shared with confirmed guests. lucidsounddomain.com";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const DOMAIN_CORE_LINE =
  "a deep listening dance floor that asks for nothing except your presence";
const PORTAL_RITUALS = ["arrive unrushed", "listen fully", "move when moved"];

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.(REDUCED_MOTION_QUERY).matches
  );
}

function scrollMotionOptions() {
  return { behavior: prefersReducedMotion() ? "auto" : "smooth" };
}

// ── Session persistence ──
const SESSION_KEY = "lsd_session";
const SESSION_TTL_MS = 5 * 24 * 60 * 60 * 1000; // 5 days
const SUBSCRIBER_KEY = "lsd_subscriber";

// Someone who entered recently skips the entry ritual.
function hasRecentEntry() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return false;
    const { ts } = JSON.parse(raw);
    if (Date.now() - ts > SESSION_TTL_MS) {
      localStorage.removeItem(SESSION_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function saveEntry() {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ts: Date.now() }));
  } catch {}
}

// A subscriber's referral code, for their invite link.
function loadSubscriberCode() {
  try {
    return localStorage.getItem(SUBSCRIBER_KEY);
  } catch {
    return null;
  }
}

function saveSubscriberCode(code) {
  try {
    localStorage.setItem(SUBSCRIBER_KEY, code);
  } catch {}
}

// Landing only uses the two atmospheric shots
// bg-2-disco.jpg dropped from the entry screen — its mirror-ball facets
// read as scattered white orbs once dimmed; HeartbeatGlow now draws its
// own light-ray "paths" instead, fully controllable and orb-free.
const LANDING_BACKGROUNDS = [
  { url: "/bg-1-sky.jpg", position: "center center", size: "cover" },
];

// Home gets all three, including the red one
const HOME_BACKGROUNDS = [
  { url: "/bg-1-sky.jpg", position: "center center", size: "cover" },
  { url: "/bg-2-disco.jpg", position: "center center", size: "cover" },
  { url: "/bg-3-red.jpg", position: "center center", size: "cover" },
];

function fmtPortalDate(isoDate) {
  if (!isoDate) return null;
  const [year, month, day] = isoDate.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export default function App() {
  const [screen, setScreen] = useState(() =>
    hasRecentEntry() ? "home" : "landing",
  );
  const [referralCode, setReferralCode] = useState(loadSubscriberCode);
  const [nextPortalDate, setNextPortalDate] = useState(null);
  const [upcomingPortalDate, setUpcomingPortalDate] = useState(null);
  const [nextPortalGuest, setNextPortalGuest] = useState(null);
  const [upcomingPortalGuest, setUpcomingPortalGuest] = useState(null);
  const [artist1Name, setArtist1Name] = useState(null);
  const [artist1Bio, setArtist1Bio] = useState(null);
  const [artist2Name, setArtist2Name] = useState(null);
  const [artist2Bio, setArtist2Bio] = useState(null);
  const [artist1PhotoUrl, setArtist1PhotoUrl] = useState(null);
  const [artist2PhotoUrl, setArtist2PhotoUrl] = useState(null);

  useEffect(() => {
    apiGetSettings()
      .then(
        ({
          nextPortalDate,
          upcomingPortalDate,
          nextPortalGuest,
          upcomingPortalGuest,
          artist1Name,
          artist1Bio,
          artist2Name,
          artist2Bio,
          artist1PhotoUrl,
          artist2PhotoUrl,
        }) => {
          setNextPortalDate(nextPortalDate ?? null);
          setUpcomingPortalDate(upcomingPortalDate ?? null);
          setNextPortalGuest(nextPortalGuest ?? null);
          setUpcomingPortalGuest(upcomingPortalGuest ?? null);
          setArtist1Name(artist1Name ?? null);
          setArtist1Bio(artist1Bio ?? null);
          setArtist2Name(artist2Name ?? null);
          setArtist2Bio(artist2Bio ?? null);
          setArtist1PhotoUrl(artist1PhotoUrl ?? null);
          setArtist2PhotoUrl(artist2PhotoUrl ?? null);
        },
      )
      .catch(() => {});
  }, []);

  function handleHome() {
    saveEntry();
    setScreen("home");
  }

  function handleSubscribed(code) {
    saveSubscriberCode(code);
    setReferralCode(code);
  }

  if (screen === "home")
    return (
      <>
        <Home
          referralCode={referralCode}
          onSubscribed={handleSubscribed}
          nextPortalDate={nextPortalDate}
          upcomingPortalDate={upcomingPortalDate}
          nextPortalGuest={nextPortalGuest}
          upcomingPortalGuest={upcomingPortalGuest}
          artist1Name={artist1Name}
          artist1Bio={artist1Bio}
          artist2Name={artist2Name}
          artist2Bio={artist2Bio}
          artist1PhotoUrl={artist1PhotoUrl}
          artist2PhotoUrl={artist2PhotoUrl}
        />
      </>
    );
  return (
    <div className="app">
      <Landing onHome={handleHome} />
    </div>
  );
}

const JOURNEY_SECTIONS = [
  { id: "home", label: "Regulation" },
  { id: "domain", label: "Arrival" },
  { id: "flow", label: "Program" },
  { id: "contact", label: "Selectors" },
  { id: "archive", label: "Archive" },
  { id: "contribute", label: "Participate" },
];

function Home({
  referralCode,
  onSubscribed,
  nextPortalDate,
  upcomingPortalDate,
  nextPortalGuest,
  upcomingPortalGuest,
  artist1Name,
  artist1Bio,
  artist2Name,
  artist2Bio,
  artist1PhotoUrl,
  artist2PhotoUrl,
}) {
  const [bg] = useState(
    () => HOME_BACKGROUNDS[Math.floor(Math.random() * HOME_BACKGROUNDS.length)],
  );
  const [active, setActive] = useState("home");
  const [page, setPage] = useState("home");
  const [logoVisible, setLogoVisible] = useState(true);
  const [heroHintVisible, setHeroHintVisible] = useState(true);
  const [bgReady, setBgReady] = useState(false);
  const [contentReady, setContentReady] = useState(false);
  const [navReady, setNavReady] = useState(false);
  const pageRef = useRef(null);
  const intersecting = useRef(new Set());
  const activeRef = useRef("home");
  const logoVisibleRef = useRef(true);
  const heroHintVisibleRef = useRef(true);

  // Entrance sequence: bg → content → nav bar
  useEffect(() => {
    if (prefersReducedMotion()) {
      setBgReady(true);
      setContentReady(true);
      setNavReady(true);
      return;
    }

    const t1 = setTimeout(() => setBgReady(true), 80);
    const t2 = setTimeout(() => setContentReady(true), 1400);
    const t3 = setTimeout(() => setNavReady(true), 2600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  // Section activation + one-time reveal
  useEffect(() => {
    const el = pageRef.current;
    if (!el) return;
    const sections = el.querySelectorAll("[data-section]");
    const revealed = new Set();
    const ob = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const id = e.target.dataset.section;

          // Always update active for timeline + chevron visibility
          if (id && activeRef.current !== id) {
            activeRef.current = id;
            setActive(id);
          }

          // One-time animation reveal
          if (!revealed.has(e.target)) {
            revealed.add(e.target);
            const kids = Array.from(e.target.querySelectorAll(".j-animate"));
            kids.forEach((child, i) => {
              child.style.transitionDelay = prefersReducedMotion()
                ? "0ms"
                : `${i * 110}ms`;
            });
            e.target.classList.add("is-visible");
          }
        });
      },
      { root: el, threshold: 0.35 },
    );
    sections.forEach((s) => ob.observe(s));
    return () => ob.disconnect();
  }, []);

  // Logo visibility — hide when between sections
  useEffect(() => {
    const el = pageRef.current;
    if (!el) return;
    const firstView = el.querySelector(".home-first-view");
    const targets = [firstView, ...el.querySelectorAll(".j-section")].filter(
      Boolean,
    );

    const ob = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) intersecting.current.add(e.target);
          else intersecting.current.delete(e.target);
        });
        const nextLogoVisible = intersecting.current.size > 0;
        const firstViewVisible = firstView
          ? intersecting.current.has(firstView)
          : false;

        if (logoVisibleRef.current !== nextLogoVisible) {
          logoVisibleRef.current = nextLogoVisible;
          setLogoVisible(nextLogoVisible);
        }

        if (heroHintVisibleRef.current !== firstViewVisible) {
          heroHintVisibleRef.current = firstViewVisible;
          setHeroHintVisible(firstViewVisible);
        }
      },
      { root: el, threshold: 0.05 },
    );

    targets.forEach((t) => ob.observe(t));
    return () => ob.disconnect();
  }, []);

  // Paged layout: one heading at a time, picked from the tabs up top.
  const goToPage = (id) => {
    setPage(id);
    setActive(id);
    activeRef.current = id;
    if (pageRef.current) pageRef.current.scrollTop = 0;
  };

  // Reveal the page that just became current (the scroll observer can't
  // see sections that were display:none when it attached).
  useEffect(() => {
    const target = pageRef.current?.querySelector(`[data-section="${page}"]`);
    if (!target || target.classList.contains("is-visible")) return;
    const kids = Array.from(target.querySelectorAll(".j-animate"));
    kids.forEach((child, i) => {
      child.style.transitionDelay = prefersReducedMotion() ? "0ms" : `${i * 90}ms`;
    });
    requestAnimationFrame(() => target.classList.add("is-visible"));
  }, [page]);

  const scrollToJourney = () => goToPage("domain");

  return (
    <div ref={pageRef} className="home-page is-paged" data-page={page}>
      {/* Background fixed behind all scroll content */}
      <div
        className={`home-bg${bgReady ? " is-entered" : ""}`}
        style={{
          backgroundImage: `url(${bg.url})`,
          backgroundPosition: bg.position,
          backgroundSize: bg.size,
        }}
      />
      <div className={`home-veil${bgReady ? " is-entered" : ""}`} />

      {/* ── Fixed logo — visible when in a section, hidden between ── */}
      <div className={`home-logo${logoVisible ? " is-visible" : ""}`}>
        <span className="home-logo-word">LUCID</span>
        <span className="home-logo-word">SOUND</span>
        <span className="home-logo-word">DOMAIN</span>
      </div>

      <PageTabs page={page} onSelect={goToPage} navReady={navReady} />

      {/* ── First viewport ── */}
      <div
        className={`home-first-view${contentReady ? " is-entered" : ""}`}
        data-section="home"
      >
        <div className="home-center">
          <p className="home-regulation-title">( Regulation )</p>
          <p className="home-essence">{DOMAIN_CORE_LINE}</p>
          <div className="home-ritual-row" aria-label="Domain ritual">
            {PORTAL_RITUALS.map((ritual, index) => (
              <span key={ritual} className="home-ritual-item">
                {ritual}
                {index < PORTAL_RITUALS.length - 1 && (
                  <span className="home-ritual-divider" aria-hidden="true">
                    /
                  </span>
                )}
              </span>
            ))}
          </div>
          <p className="home-next-label">next portal opening on</p>
          <p className="home-next-date">
            {nextPortalDate
              ? fmtPortalDate(nextPortalDate)
              : PORTAL_DATE_PENDING_COPY}
          </p>
          <p className="home-next-time">
            {PORTAL_START_LABEL} – {PORTAL_END_LABEL}
          </p>
          {nextPortalGuest && (
            <p className="home-next-guest">w/{nextPortalGuest}</p>
          )}
          <CalendarButtons nextPortalDate={nextPortalDate} />
          <p className="home-upcoming-title">Upcoming portals</p>
          <p className="home-upcoming-date">
            {upcomingPortalDate
              ? fmtPortalDate(upcomingPortalDate)
              : UPCOMING_DATE_PENDING_COPY}
          </p>
          {upcomingPortalGuest && (
            <p className="home-upcoming-guest">w/{upcomingPortalGuest}</p>
          )}
          <a
            href="https://www.instagram.com/lucidsounddomain/"
            target="_blank"
            rel="noopener noreferrer"
            className="home-ig-link"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <circle cx="12" cy="12" r="4" />
              <circle
                cx="17.5"
                cy="6.5"
                r="0.6"
                fill="currentColor"
                stroke="none"
              />
            </svg>
          </a>
        </div>
        <ScrollHint onClick={scrollToJourney} visible={heroHintVisible} />
      </div>

      {/* ── Journey ── */}
      <div className="journey-layout">
        {/* Sticky timeline sidebar */}
        <div className="j-timeline-wrap">
          <JourneyTimeline active={active} pageRef={pageRef} />
        </div>

        {/* Sections */}
        <div className="journey-sections">
          {/* ── The Domain ── */}
          <section id="j-domain" className="j-section" data-section="domain">
            <div className="j-domain-cols">
              {/* Left: all text */}
              <div className="j-domain-text">
                <h2 className="j-animate j-section-heading">Arrival</h2>
                <p className="j-animate j-domain-intro">
                  The Lucid Sound Domain is a deep listening dance floor that
                  asks for nothing except your presence.
                </p>
                <p className="j-animate j-domain-intro">
                  In return, it offers something rare: uninterrupted
                  listening.
                </p>
                <p className="j-animate j-domain-intro">
                  A place to slow down before moving again.
                </p>
                <p className="j-animate j-domain-disclaimer">
                  Please help protect the listening experience by
                  refraining from conversation and phone use during
                  Regulation (8:00-9:00 PM).
                </p>
              </div>

              {/* Right: big image */}
              <div className="j-animate j-domain-image-wrap">
                <ZoomableImage
                  src="/soundsystem-boundary.jpg"
                  alt="Lucid Sound Domain sound system"
                  href="https://www.instagram.com/p/DV1a4kwjU8B/"
                />
                <a
                  href="https://www.instagram.com/p/DV1a4kwjU8B/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="j-image-caption-link"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="j-ig-icon"
                  >
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle
                      cx="17.5"
                      cy="6.5"
                      r="0.6"
                      fill="currentColor"
                      stroke="none"
                    />
                  </svg>
                  the soundsystem as a boundary object ↗
                </a>
              </div>
            </div>
          </section>

          {/* ── Flow ── */}
          <section id="j-flow" className="j-section" data-section="flow">
            <h2 className="j-animate j-section-heading">Program</h2>
            <div className="j-animate j-attend-schedule">
              <p className="j-attend-slot">{PORTAL_START_LABEL} · Arrival</p>
              <p className="j-attend-note">
                Settle into the space, browse the library, and prepare to
                listen.
              </p>
              <p className="j-attend-slot">
                {PORTAL_FINAL_ARRIVAL_LABEL} · Final Arrival
              </p>
              <p className="j-attend-note">
                The listening room is sealed from 8:00-9:00 PM.
              </p>
              <p className="j-attend-slot">
                {artist1Name
                  ? `8:00 PM · Regulation w/ ${artist1Name}`
                  : "8:00 PM · Regulation"}
              </p>
              <p className="j-attend-note">Silent deep listening.</p>
              <p className="j-attend-slot">9:00 PM · Break</p>
              <p className="j-attend-note">
                Tea, snacks, and time to nourish yourself.
              </p>
              <p className="j-attend-slot">
                {artist2Name
                  ? `9:30 PM · Sensory Ritual w/ ${artist2Name}`
                  : "9:30 PM · Sensory Ritual"}
              </p>
              <p className="j-attend-note">From stillness into movement.</p>
            </div>
          </section>

          {/* ── Selectors ── */}
          <section id="j-contact" className="j-section" data-section="contact">
            <h2 className="j-animate j-section-heading">Selectors</h2>
            <div className="j-animate j-artist-grid">
              <div className="j-artist-card">
                <div className="j-artist-photo-wrap">
                  {artist1PhotoUrl ? (
                    <img
                      src={artist1PhotoUrl}
                      alt={artist1Name || "Artist 1"}
                      className="j-artist-photo"
                    />
                  ) : (
                    <div className="j-artist-photo-placeholder" />
                  )}
                </div>
                <p
                  className={`j-artist-card-name${artist1Name ? "" : " j-artist-card-name--pending"}`}
                >
                  {artist1Name || "selector to be announced"}
                </p>
                <ArtistBio bio={artist1Bio} />
              </div>
              <div className="j-artist-card">
                <div className="j-artist-photo-wrap">
                  {artist2PhotoUrl ? (
                    <img
                      src={artist2PhotoUrl}
                      alt={artist2Name || "Artist 2"}
                      className="j-artist-photo"
                    />
                  ) : (
                    <div className="j-artist-photo-placeholder" />
                  )}
                </div>
                <p
                  className={`j-artist-card-name${artist2Name ? "" : " j-artist-card-name--pending"}`}
                >
                  {artist2Name || "selector to be announced"}
                </p>
                <ArtistBio bio={artist2Bio} />
              </div>
            </div>
          </section>

          {/* ── Archive ── */}
          <section id="j-archive" className="j-section" data-section="archive">
            <h2 className="j-animate j-section-heading">Archive</h2>
            <ArchiveSection />
          </section>

          {/* ── Participate ── */}
          <section
            id="j-contribute"
            className="j-section"
            data-section="contribute"
          >
            <h2 className="j-animate j-section-heading">Participate</h2>
            <p className="j-animate j-section-copy">
              The Lucid Sound Domain is built on the trust of the people who
              gather within it.
            </p>
            <p className="j-animate j-section-copy" style={{ marginTop: 20 }}>
              If you&apos;d like to participate in Lucid through sound, food,
              documentation, or in any other way, please reach out to me.
            </p>
            <p className="j-animate j-section-copy" style={{ marginTop: 20 }}>
              <a
                className="j-inline-link"
                href="mailto:portal@lucidsounddomain.com"
              >
                portal@lucidsounddomain.com
              </a>
            </p>
            <SubscribeForm onSubscribed={onSubscribed} />
            {referralCode && (
              <>
                <p
                  className="j-animate j-section-copy"
                  style={{ marginTop: 28 }}
                >
                  Know someone who belongs within the Domain?
                  <br />
                  Share your unique invitation.
                </p>
                <InviteLinkButton referralCode={referralCode} />
              </>
            )}
            <SectionScrollHint
              nextId="j-outro"
              containerRef={pageRef}
              visible={active === "contribute"}
              alwaysShow
            />
          </section>
        </div>
      </div>
      <MobileTimeline active={active} pageRef={pageRef} navReady={navReady} />

      {/* ── Artist statement + footer — snaps as its own final screen ── */}
      <div id="j-outro" className="j-outro">
        <div className="j-artist-statement-wrap" aria-label="Artist statement">
          <img
            src="/artist-statement.jpg"
            alt="Artist statement"
            className="j-artist-statement-image"
          />
          <p className="j-image-subcaption j-artist-subcaption">
            questions to consider within the domain
          </p>
        </div>
        <footer className="home-fixed-footer">
          <a
            href="https://www.instagram.com/lucidsounddomain/"
            target="_blank"
            rel="noopener noreferrer"
            className="home-footer-ig"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ width: 16, height: 16 }}
            >
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <circle cx="12" cy="12" r="4" />
              <circle
                cx="17.5"
                cy="6.5"
                r="0.6"
                fill="currentColor"
                stroke="none"
              />
            </svg>
          </a>
          <p className="home-footer-tagline">remain present</p>
          <p className="home-footer-copy">Lucid Sound Domain &copy; 2026</p>
        </footer>
      </div>
    </div>
  );
}

function ArtistBio({ bio }) {
  if (!bio) return null;
  const paragraphs = bio
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <div className="j-artist-card-bio">
      {paragraphs.map((paragraph, index) => (
        <p key={`${paragraph.slice(0, 24)}-${index}`}>{paragraph}</p>
      ))}
    </div>
  );
}

// ── Wide arc at the bottom of the first view ──
function ScrollHint({ onClick, visible }) {
  return (
    <button
      className={`scroll-hint${visible ? " is-visible" : ""}`}
      onClick={onClick}
      aria-label="Scroll to explore"
    >
      <span className="scroll-hint-chevron">
        <svg viewBox="0 0 24 12" fill="none">
          <polyline
            points="2,1 12,10 22,1"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </button>
  );
}

// ── Scroll hint at the bottom of each journey section ──
function SectionScrollHint({ nextId, containerRef, visible, alwaysShow }) {
  const handleClick = () => {
    containerRef.current
      ?.querySelector(`#${nextId}`)
      ?.scrollIntoView(scrollMotionOptions());
  };
  return (
    <button
      className={`section-scroll-hint${visible ? " is-visible" : ""}${alwaysShow ? " always-show" : ""}`}
      onClick={handleClick}
      aria-label="Next section"
    >
      <svg viewBox="0 0 24 12" fill="none" className="section-chevron">
        <polyline
          points="2,1 12,10 22,1"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

// ── Zoomable image lightbox ──
function ZoomableImage({ src, alt, href }) {
  const [open, setOpen] = useState(false);
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const dragging = useRef(false);
  const last = useRef({ x: 0, y: 0 });
  const imgRef = useRef(null);

  // Reset when closed
  useEffect(() => {
    if (!open) {
      setScale(1);
      setPos({ x: 0, y: 0 });
    }
  }, [open]);

  // Escape to close
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const onWheel = (e) => {
    e.preventDefault();
    setScale((s) => Math.min(6, Math.max(1, s - e.deltaY * 0.004)));
  };

  const onMouseDown = (e) => {
    if (scale <= 1) return;
    dragging.current = true;
    last.current = { x: e.clientX, y: e.clientY };
  };
  const onMouseMove = (e) => {
    if (!dragging.current) return;
    const dx = e.clientX - last.current.x;
    const dy = e.clientY - last.current.y;
    last.current = { x: e.clientX, y: e.clientY };
    setPos((p) => ({ x: p.x + dx, y: p.y + dy }));
  };
  const onMouseUp = () => {
    dragging.current = false;
  };

  return (
    <>
      <img
        src={src}
        alt={alt}
        className="j-domain-img"
        onClick={() => setOpen(true)}
      />

      {open && (
        <div className="lightbox-overlay" onClick={() => setOpen(false)}>
          <div
            className="lightbox-inner"
            onClick={(e) => e.stopPropagation()}
            onWheel={onWheel}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
          >
            <img
              ref={imgRef}
              src={src}
              alt={alt}
              className="lightbox-img"
              style={{
                transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})`,
                cursor: scale > 1 ? "grab" : "zoom-in",
              }}
              draggable={false}
            />
            <div className="lightbox-actions">
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="lightbox-ig-link"
                onClick={(e) => e.stopPropagation()}
              >
                view on instagram
              </a>
              <button className="lightbox-close" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ── Perforated ticket tabs: one per heading, pinned up top ──
function PageTabs({ page, onSelect, navReady }) {
  return (
    <nav
      className={`page-tabs${navReady ? " is-entered" : ""}`}
      aria-label="Sections"
    >
      <div className="page-tabs-row">
        {JOURNEY_SECTIONS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={`page-tab${s.id === page ? " is-active" : ""}`}
            aria-current={s.id === page ? "page" : undefined}
            onClick={() => onSelect(s.id)}
          >
            <span className="page-tab-num">{String(i + 1).padStart(2, "0")}</span>
            <span className="page-tab-label">{s.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}

// ── Vertical timeline sidebar ──
function JourneyTimeline({ active, pageRef }) {
  const activeIdx = JOURNEY_SECTIONS.findIndex((s) => s.id === active);
  const fillPct =
    activeIdx <= 0 ? 0 : (activeIdx / (JOURNEY_SECTIONS.length - 1)) * 100;

  return (
    <nav className="j-timeline">
      {/* Track + fill line */}
      <span className="j-track">
        <span className="j-track-fill" style={{ height: `${fillPct}%` }} />
      </span>

      {JOURNEY_SECTIONS.map((s, i) => (
        <a
          key={s.id}
          href="#"
          onClick={(e) => {
            e.preventDefault();
            if (s.id === "home") {
              pageRef.current?.scrollTo({ top: 0, ...scrollMotionOptions() });
            } else {
              pageRef.current
                ?.querySelector(`#j-${s.id}`)
                ?.scrollIntoView(scrollMotionOptions());
            }
          }}
          className={`j-node${s.id === active ? " is-active" : ""}${i < activeIdx ? " is-past" : ""}`}
        >
          <span className="j-node-dot">
            <span className="j-node-ring" />
          </span>
          <span className="j-node-label">{s.label}</span>
        </a>
      ))}
    </nav>
  );
}

// ── Horizontal bottom timeline for mobile ──
function MobileTimeline({ active, pageRef, navReady }) {
  const activeIdx = JOURNEY_SECTIONS.findIndex((s) => s.id === active);
  const fillPct =
    activeIdx <= 0 ? 0 : (activeIdx / (JOURNEY_SECTIONS.length - 1)) * 100;

  return (
    <nav className={`j-timeline-mobile${navReady ? " is-entered" : ""}`}>
      <span className="j-track-h">
        <span className="j-track-h-fill" style={{ width: `${fillPct}%` }} />
      </span>
      {JOURNEY_SECTIONS.map((s, i) => (
        <a
          key={s.id}
          href="#"
          onClick={(e) => {
            e.preventDefault();
            if (s.id === "home") {
              pageRef.current?.scrollTo({ top: 0, ...scrollMotionOptions() });
            } else {
              pageRef.current
                ?.querySelector(`#j-${s.id}`)
                ?.scrollIntoView(scrollMotionOptions());
            }
          }}
          className={`j-mnode${s.id === active ? " is-active" : ""}${i < activeIdx ? " is-past" : ""}`}
        >
          <span className="j-mnode-label">{s.label}</span>
          <span className="j-mnode-dot">
            <span className="j-mnode-ring" />
          </span>
        </a>
      ))}
    </nav>
  );
}

// ── Archive: time capsule ──

// Deterministic pseudo-random so the pile scatters the same way per photo
function scatterRand(i, salt) {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function ArchiveSection() {
  const [photos, setPhotos] = useState([]);
  const [videos, setVideos] = useState([]);
  const [zoomPhoto, setZoomPhoto] = useState(null);
  const [zoomVideo, setZoomVideo] = useState(null);

  useEffect(() => {
    apiGetArchive()
      .then(({ photos, videos }) => {
        setPhotos(photos ?? []);
        setVideos(videos ?? []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!zoomPhoto && !zoomVideo) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setZoomPhoto(null);
        setZoomVideo(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomPhoto, zoomVideo]);

  if (!photos.length && !videos.length) {
    return (
      <p className="j-animate j-archive-empty">
        the archive is still being written. return after the next portal.
      </p>
    );
  }

  return (
    <>
      {photos.length > 0 && (
        <>
          <p className="j-animate j-archive-hint">
            moments preserved from previous portals
          </p>
          <PolaroidPile photos={photos} onPhotoClick={setZoomPhoto} />
        </>
      )}
      {videos.length > 0 && (
        <>
          <p className="j-animate j-archive-hint j-archive-hint--reels">
            recovered reels — moments in motion
          </p>
          <div className="j-animate archive-video-grid">
            {videos.map((v, i) => {
              const label =
                v.caption || `Regulation ${String(i + 1).padStart(2, "0")}`;
              return (
                <button
                  key={v.id}
                  type="button"
                  className="archive-video-card"
                  onClick={() => setZoomVideo(v)}
                  aria-label={`play ${label}`}
                >
                  <div className="archive-video-thumb">
                    {v.type === "youtube" ? (
                      <img src={v.thumb} alt="" draggable={false} />
                    ) : (
                      <video src={v.url} preload="metadata" muted playsInline />
                    )}
                    <span className="archive-video-play" aria-hidden="true">
                      ▶
                    </span>
                  </div>
                  <span className="archive-video-caption">{label}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
      {zoomPhoto && (
        <div className="polaroid-lightbox" onClick={() => setZoomPhoto(null)}>
          <div
            className="polaroid polaroid--zoom"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={zoomPhoto.url}
              alt={zoomPhoto.caption || "archive photo"}
              draggable={false}
            />
            {zoomPhoto.caption && (
              <span className="polaroid-caption">{zoomPhoto.caption}</span>
            )}
          </div>
          <button
            type="button"
            className="projector-close"
            onClick={() => setZoomPhoto(null)}
            aria-label="put the photo back"
          >
            ✕
          </button>
        </div>
      )}
      {zoomVideo && (
        <div className="polaroid-lightbox" onClick={() => setZoomVideo(null)}>
          <div
            className="archive-video-zoom"
            onClick={(e) => e.stopPropagation()}
          >
            {zoomVideo.type === "youtube" ? (
              <iframe
                src={`${zoomVideo.url}?autoplay=1&rel=0`}
                title={zoomVideo.caption || "archive video"}
                allow="autoplay; encrypted-media; fullscreen"
                allowFullScreen
              />
            ) : (
              <video
                src={zoomVideo.url}
                controls
                autoPlay
                playsInline
                preload="metadata"
              />
            )}
            {zoomVideo.caption && (
              <span className="archive-video-zoom-caption">
                {zoomVideo.caption}
              </span>
            )}
          </div>
          <button
            type="button"
            className="projector-close"
            onClick={() => setZoomVideo(null)}
            aria-label="close video"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}

function PolaroidPile({ photos, onPhotoClick }) {
  const wrapRef = useRef(null);
  // id -> { x, y (% of container), rot (deg) }
  const [pos, setPos] = useState({});
  // z-order: last id in the array sits on top
  const [order, setOrder] = useState([]);
  const dragRef = useRef(null);

  useEffect(() => {
    const next = {};
    photos.forEach((ph, i) => {
      next[ph.id] = {
        x: 4 + scatterRand(i, 1) * 62,
        y: 4 + scatterRand(i, 2) * 44,
        rot: -13 + scatterRand(i, 3) * 26,
      };
    });
    setPos(next);
    setOrder(photos.map((ph) => ph.id));
  }, [photos]);

  function onPointerDown(e, id) {
    const wrap = wrapRef.current;
    const p = pos[id];
    if (!wrap || !p) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = wrap.getBoundingClientRect();
    dragRef.current = {
      id,
      startX: e.clientX,
      startY: e.clientY,
      origX: (p.x / 100) * rect.width,
      origY: (p.y / 100) * rect.height,
      rect,
      moved: 0,
    };
    setOrder((o) => [...o.filter((x) => x !== id), id]);
  }

  function onPointerMove(e) {
    const d = dragRef.current;
    if (!d) return;
    d.moved = Math.max(
      d.moved,
      Math.hypot(e.clientX - d.startX, e.clientY - d.startY),
    );
    const nx = d.origX + (e.clientX - d.startX);
    const ny = d.origY + (e.clientY - d.startY);
    setPos((p) => ({
      ...p,
      [d.id]: {
        ...p[d.id],
        x: Math.max(-8, Math.min(80, (nx / d.rect.width) * 100)),
        y: Math.max(-4, Math.min(86, (ny / d.rect.height) * 100)),
      },
    }));
  }

  function onPointerUp() {
    const d = dragRef.current;
    dragRef.current = null;
    // Barely moved = a tap, not a drag — hold the photo up to look closer
    if (d && d.moved < 6 && onPhotoClick) {
      const ph = photos.find((x) => x.id === d.id);
      if (ph) onPhotoClick(ph);
    }
  }

  return (
    <div ref={wrapRef} className="j-animate polaroid-table">
      {photos.map((ph) => {
        const p = pos[ph.id];
        if (!p) return null;
        return (
          <div
            key={ph.id}
            className="polaroid"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              transform: `rotate(${p.rot}deg)`,
              zIndex: order.indexOf(ph.id) + 1,
            }}
            onPointerDown={(e) => onPointerDown(e, ph.id)}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <img src={ph.url} alt={ph.caption || "archive photo"} draggable={false} />
            {ph.caption && <span className="polaroid-caption">{ph.caption}</span>}
          </div>
        );
      })}
    </div>
  );
}

function portalCalDates(isoDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate || "")) return null;
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = `${String(year).padStart(4, "0")}${String(month).padStart(2, "0")}${String(day).padStart(2, "0")}`;
  return {
    start: `${date}T190000`,
    end: `${date}T223000`,
  };
}

function escapeIcsText(value) {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\n/g, "\\n");
}

function CalendarButtons({ nextPortalDate }) {
  const cal = portalCalDates(nextPortalDate);
  const location = PUBLIC_CALENDAR_LOCATION;

  const ics = cal
    ? [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "PRODID:-//Lucid Sound Domain//EN",
        "BEGIN:VEVENT",
        `DTSTART;TZID=${PORTAL_TIME_ZONE}:${cal.start}`,
        `DTEND;TZID=${PORTAL_TIME_ZONE}:${cal.end}`,
        "SUMMARY:Lucid Sound Domain - Portal Opening",
        `DESCRIPTION:${escapeIcsText(CALENDAR_DESCRIPTION)}`,
        `LOCATION:${escapeIcsText(location)}`,
        "URL:https://lucidsounddomain.com",
        "END:VEVENT",
        "END:VCALENDAR",
      ].join("\r\n")
    : null;

  const googleUrl = cal
    ? "https://calendar.google.com/calendar/render?" +
      new URLSearchParams({
        action: "TEMPLATE",
        text: "Lucid Sound Domain - Portal Opening",
        dates: `${cal.start}/${cal.end}`,
        details: CALENDAR_DESCRIPTION,
        location,
        ctz: PORTAL_TIME_ZONE,
      }).toString()
    : null;

  if (!cal) return null;

  return (
    <div className="cal-btns">
      <a
        href={googleUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="cal-btn"
      >
        <GoogleCalIcon />
        add to google calendar
      </a>
      <a
        href={"data:text/calendar;charset=utf-8," + encodeURIComponent(ics)}
        download="lucid-sound-domain-portal.ics"
        className="cal-btn"
      >
        <AppleCalIcon />
        add to apple calendar
      </a>
    </div>
  );
}

function GoogleCalIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="4"
        width="18"
        height="17"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <line
        x1="3"
        y1="9"
        x2="21"
        y2="9"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <line
        x1="8"
        y1="2"
        x2="8"
        y2="6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line
        x1="16"
        y1="2"
        x2="16"
        y2="6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function AppleCalIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="4"
        width="18"
        height="17"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <line
        x1="3"
        y1="9"
        x2="21"
        y2="9"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <line
        x1="8"
        y1="2"
        x2="8"
        y2="6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line
        x1="16"
        y1="2"
        x2="16"
        y2="6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <text
        x="12"
        y="19"
        textAnchor="middle"
        fontSize="7"
        fill="currentColor"
        fontFamily="system-ui"
      >
        22
      </text>
    </svg>
  );
}

function PowerIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    >
      <path d="M18.36 6.64A9 9 0 1 1 5.64 6.64" />
      <line x1="12" y1="2" x2="12" y2="12" />
    </svg>
  );
}

// ── Subscribe: the one way to join the community list ──
function SubscribeForm({ onSubscribed }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [referrer, setReferrer] = useState("");
  const [inboundRefName, setInboundRefName] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | sending | joined | already | error

  // Arriving through someone's ?ref= link already says who brought them.
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("ref");
    if (!code) return;
    apiLookupRefCode(code)
      .then(({ found, name: refName }) => {
        if (found) setInboundRefName(refName);
      })
      .catch(() => {});
  }, []);

  const canSubmit =
    name.trim().length > 0 && isEmailValid(email) && status !== "sending";

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    setStatus("sending");
    try {
      const { referralCode, status: joinStatus } = await apiJoinWaitlist({
        name: name.trim(),
        contact: email.trim(),
        referredBy: inboundRefName || referrer.trim() || undefined,
      });
      if (referralCode) onSubscribed(referralCode);
      setStatus(joinStatus === "joined" ? "joined" : "already");
    } catch {
      setStatus("error");
    }
  }

  if (status === "joined" || status === "already") {
    return (
      <p className="j-animate j-section-copy j-subscribe-done">
        {status === "joined"
          ? "you're on the list. a letter is on its way (check promotions if it hides)."
          : "you're already on the list. see you at the next one."}
      </p>
    );
  }

  return (
    <form className="j-animate j-subscribe" onSubmit={handleSubmit}>
      <p className="j-section-copy" style={{ marginTop: 28 }}>
        Add your email to hear about future shows.
      </p>
      <input
        className="j-subscribe-input"
        type="text"
        placeholder="your name"
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input
        className="j-subscribe-input"
        type="email"
        placeholder="email address"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {!inboundRefName && (
        <input
          className="j-subscribe-input"
          type="text"
          placeholder="who brought you here? (optional)"
          autoComplete="off"
          value={referrer}
          onChange={(e) => setReferrer(e.target.value)}
        />
      )}
      <button type="submit" className="j-invite-power" disabled={!canSubmit}>
        <PowerIcon />
        <span>{status === "sending" ? "sending" : "subscribe"}</span>
      </button>
      {status === "error" && (
        <p className="j-subscribe-error">
          the portal flickered. try once more.
        </p>
      )}
    </form>
  );
}

function InviteLinkButton({ referralCode }) {
  const [copied, setCopied] = useState(false);
  const inviteUrl = referralCode
    ? `https://lucidsounddomain.com/?ref=${referralCode}`
    : "https://lucidsounddomain.com";

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      className={`j-animate j-invite-power${copied ? " is-copied" : ""}`}
      onClick={handleCopy}
      aria-label="Copy invite link"
    >
      <PowerIcon />
      <span>{copied ? "link copied" : "copy invite link"}</span>
    </button>
  );
}

function isEmailValid(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

// ── Slow warm ambient glow behind the entry screen — a generative
// placeholder for a future real video loop. A soft circle breathing on
// one shared ~5.5s cycle. Nothing sudden or "woo woo". ──
const GLOW_CYCLE_MS = 5500;

function HeartbeatGlow({ circleRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const reduced = prefersReducedMotion();

    // Sized off the window, not canvas.clientWidth/clientHeight — reading
    // the canvas's own box can race layout (position: absolute; inset: 0
    // hasn't necessarily resolved yet), and a buffer captured at the wrong
    // aspect ratio gets stretched non-uniformly by the browser, turning a
    // circular gradient into an egg. The canvas always fills the viewport,
    // so window dimensions are correct with no timing dependency.
    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    // Falls back to viewport center/46% until the eclipse circle has
    // actually laid out, then tracks its real position every frame so the
    // glow can never drift out of alignment with it.
    function getCenter() {
      const rect = circleRef?.current?.getBoundingClientRect();
      if (rect && rect.width > 0) {
        return { cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2 };
      }
      return { cx: width / 2, cy: height * 0.46 };
    }

    function drawGlow(cx, cy, pulse) {
      // Radius swings more than before (0.05 vs 0.035) and alpha swings a
      // full 3x (0.08→0.24, not 0.11→0.22) — the previous range was too
      // narrow to read as "breathing" once the rays were also adding their
      // own brightness on top of it.
      const baseR = Math.min(width, height) * (0.27 + pulse * 0.05);
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR);
      const alpha = 0.08 + pulse * 0.16;
      glow.addColorStop(0, `rgba(255, 150, 60, ${alpha})`);
      glow.addColorStop(0.4, `rgba(230, 120, 45, ${alpha * 0.7})`);
      glow.addColorStop(0.7, `rgba(180, 80, 25, ${alpha * 0.32})`);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }

    let raf = null;
    const startTime = performance.now();

    function frame(now) {
      const t = now - startTime;
      // Full clear, not an accumulating trailing fade — the fade approach
      // stacks hundreds of low-alpha fills over time, which quantizes into
      // visible banding/graininess on an 8-bit canvas. A fresh gradient
      // every frame is what actually renders smooth.
      ctx.clearRect(0, 0, width, height);

      const pulse = (1 + Math.sin((t / GLOW_CYCLE_MS) * Math.PI * 2 - Math.PI / 2)) / 2; // 0..1
      const { cx, cy } = getCenter();
      drawGlow(cx, cy, pulse);

      raf = requestAnimationFrame(frame);
    }

    if (reduced) {
      // One still frame: soft centered glow, no motion.
      const { cx, cy } = getCenter();
      drawGlow(cx, cy, 0.5);
    } else {
      raf = requestAnimationFrame(frame);
    }

    return () => {
      window.removeEventListener("resize", resize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [circleRef]);

  return <canvas ref={canvasRef} className="heartbeat-glow" />;
}

function Landing({ onHome }) {
  const [bg] = useState(
    () =>
      LANDING_BACKGROUNDS[
        Math.floor(Math.random() * LANDING_BACKGROUNDS.length)
      ],
  );

  // ── Refs ──
  const skipIntroRef = useRef(null);
  const bgSlideRef = useRef(null);
  const splashRef = useRef(null);
  const welcomeRef = useRef(null);
  const welcomeTextRef = useRef(null);
  const whoTextRef = useRef(null);
  const diskRef = useRef(null);
  const ringRef = useRef(null);
  const circleRef = useRef(null);
  const inputWrapRef = useRef(null);
  const lineRef = useRef(null);
  const innerWhiteRef = useRef(null);
  const domainTextRef = useRef(null);
  const initiatedTextRef = useRef(null);
  const flashOverlayRef = useRef(null);

  function handleEnterDomain() {
    skipIntroRef.current?.();
    handlePowerPress();
  }

  // ── Power button: full shutdown sequence ──
  function handlePowerPress() {
    if (prefersReducedMotion()) {
      onHome();
      return;
    }

    // 1 — fade out everything except the circle
    const fadeEls = [
      bgSlideRef.current,
      splashRef.current,
      diskRef.current,
      ringRef.current,
      inputWrapRef.current,
      welcomeTextRef.current,
      whoTextRef.current,
    ].filter(Boolean);

    fadeEls.forEach((el) => {
      const s = { o: parseFloat(el.style.opacity || "1") };
      animate(s, {
        o: 0,
        duration: 900,
        ease: "out(2)",
        onRender: () => {
          el.style.opacity = s.o;
        },
      });
    });

    // 2 — white blooms inside the circle
    const inner = innerWhiteRef.current;
    if (inner) {
      const s = { o: 0 };
      animate(s, {
        o: 1,
        duration: 1600,
        delay: 800,
        ease: "out(3)",
        onRender: () => {
          inner.style.opacity = s.o;
        },
      });
    }

    // 3 — "domain" floats in below circle (~2s after white is full)
    const domEl = domainTextRef.current;
    if (domEl) {
      const s = { o: 0, ty: 14 };
      animate(s, {
        o: 1,
        ty: 0,
        duration: 700,
        delay: 2600,
        ease: "out(2)",
        onRender: () => {
          domEl.style.opacity = s.o;
          domEl.style.transform = `translateY(${s.ty}px)`;
        },
      });
    }

    // 4 — "initiated" floats in just after
    const initEl = initiatedTextRef.current;
    if (initEl) {
      const s = { o: 0, ty: 14 };
      animate(s, {
        o: 1,
        ty: 0,
        duration: 700,
        delay: 3200,
        ease: "out(2)",
        onRender: () => {
          initEl.style.opacity = s.o;
          initEl.style.transform = `translateY(${s.ty}px)`;
        },
      });
    }

    // 5 — flash the whole screen white
    const flashEl = flashOverlayRef.current;
    if (flashEl) {
      const s = { o: 0 };
      animate(s, {
        o: 1,
        duration: 500,
        delay: 4200,
        ease: "in(2)",
        onRender: () => {
          flashEl.style.opacity = s.o;
        },
      });
    }

    // 6 — navigate after holding white for 0.5s
    setTimeout(onHome, 5200);
  }

  // ── Dock the splash logo in its post-intro top position instead of hiding it ──
  function dockSplashLogo() {
    const splashEl = splashRef.current;
    if (!splashEl) return;
    splashEl.style.transform = "";
    const LOGO_SCALE = 0.2;
    const sat =
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue("--sat"),
      ) || 0;
    const LOGO_TOP_PX = 4 + sat;
    const rect = splashEl.getBoundingClientRect();
    const targetTY =
      LOGO_TOP_PX +
      (rect.height * LOGO_SCALE) / 2 -
      (rect.top + rect.height / 2);
    splashEl.style.opacity = "1";
    splashEl.style.transform = `translateY(${targetTY}px) scale(${LOGO_SCALE})`;
    document.querySelectorAll(".splash-word").forEach((w) => {
      w.style.opacity = "1";
      w.style.filter = "none";
      w.classList.add("no-grid");
    });
  }

  // ── Intro animation ──
  useEffect(() => {
    if (DEV_SKIP_INTRO || prefersReducedMotion()) {
      if (bgSlideRef.current) bgSlideRef.current.style.opacity = "1";
      dockSplashLogo();
      if (welcomeRef.current) welcomeRef.current.style.opacity = "1";
      if (whoTextRef.current) {
        whoTextRef.current.style.opacity = "1";
        whoTextRef.current.style.transform = "translateY(0)";
      }
      if (inputWrapRef.current) inputWrapRef.current.style.opacity = "1";
      if (lineRef.current) lineRef.current.style.transform = "scaleX(1)";
      return;
    }

    const words = [...document.querySelectorAll(".splash-word")];
    const animations = [];
    let flickerStart = null;
    let flickerTick = null;
    let logoTimeout = null;

    if (bgSlideRef.current) bgSlideRef.current.style.opacity = "0";
    if (welcomeRef.current) welcomeRef.current.style.opacity = "0";

    words.forEach((word) => {
      word.style.opacity = "0";
      word.style.filter = "blur(6px)";
      word.style.transform = "translateY(0px)";
    });

    // Phase 1: Entrance
    words.forEach((word, i) => {
      const s = { opacity: 0, blur: 6 };
      animations.push(
        animate(s, {
          opacity: 1,
          blur: 0,
          duration: 2600,
          delay: i * 750,
          ease: "out(2)",
          onRender: () => {
            word.style.opacity = s.opacity;
            // Any filter, even blur(0px), clips the wide text-shadow glow
            // to the word's box, which shows as a rectangle while it
            // strobes. Drop the filter once the blur is gone.
            word.style.filter = s.blur > 0.05 ? `blur(${s.blur}px)` : "none";
          },
        }),
      );
    });

    // Phase 2: Strobe
    flickerStart = setTimeout(() => {
      words.forEach((word) => {
        word.classList.add("no-grid");
        word.style.filter = "none";
      });
      const born = performance.now();
      flickerTick = setInterval(() => {
        words.forEach((word) => {
          word.style.opacity = Math.random() > 0.5 ? "1" : "0";
        });
        if (performance.now() - born >= 550) {
          clearInterval(flickerTick);
          flickerTick = null;
          words.forEach((word) => {
            word.style.opacity = "0";
          });
        }
      }, 20);
    }, 6100);

    // Phase 3: Smoke
    const smokeDefs = [
      {
        fadeDelay: 6800,
        loopDelay: 7200,
        dur: 4400,
        minO: 0.1,
        maxO: 0.62,
        minB: 1.5,
        maxB: 5.5,
        ty: -5,
      },
      {
        fadeDelay: 7000,
        loopDelay: 7400,
        dur: 5900,
        minO: 0.08,
        maxO: 0.58,
        minB: 2.0,
        maxB: 6.5,
        ty: -8,
      },
      {
        fadeDelay: 6900,
        loopDelay: 7300,
        dur: 3800,
        minO: 0.12,
        maxO: 0.65,
        minB: 1.0,
        maxB: 4.5,
        ty: -4,
      },
    ];
    words.forEach((word, i) => {
      const { fadeDelay, loopDelay, dur, minO, maxO, minB, maxB, ty } =
        smokeDefs[i];
      const entry = { opacity: 0, blur: maxB };
      animations.push(
        animate(entry, {
          opacity: minO,
          blur: maxB * 0.8,
          duration: 400,
          delay: fadeDelay,
          ease: "out(2)",
          onRender: () => {
            word.style.opacity = entry.opacity;
            word.style.filter = entry.blur > 0.05 ? `blur(${entry.blur}px)` : "none";
          },
        }),
      );
      const s = { opacity: minO, blur: maxB * 0.8, ty: 0 };
      animations.push(
        animate(s, {
          opacity: maxO,
          blur: minB,
          ty,
          duration: dur,
          delay: loopDelay,
          loop: true,
          alternate: true,
          ease: "inOut(4)",
          onRender: () => {
            word.style.opacity = s.opacity;
            word.style.filter = s.blur > 0.05 ? `blur(${s.blur}px)` : "none";
            word.style.transform = `translateY(${s.ty}px)`;
          },
        }),
      );
    });

    // Photo reveal
    const slide = bgSlideRef.current;
    if (slide) {
      const sp = { opacity: 0 };
      animations.push(
        animate(sp, {
          opacity: 1,
          duration: 4000,
          delay: 6800,
          ease: "out(2)",
          onRender: () => {
            slide.style.opacity = sp.opacity;
          },
        }),
      );
    }

    // Logo to top
    logoTimeout = setTimeout(() => {
      const splashEl = splashRef.current;
      if (!splashEl) return;
      const LOGO_SCALE = 0.2;
      const sat =
        parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue("--sat"),
        ) || 0;
      const LOGO_TOP_PX = 4 + sat;
      const rect = splashEl.getBoundingClientRect();
      const targetTY =
        LOGO_TOP_PX +
        (rect.height * LOGO_SCALE) / 2 -
        (rect.top + rect.height / 2);
      const sl = { scale: 1, ty: 0 };
      animations.push(
        animate(sl, {
          scale: LOGO_SCALE,
          ty: targetTY,
          duration: 1400,
          ease: "inOut(3)",
          onRender: () => {
            splashEl.style.transform = `translateY(${sl.ty}px) scale(${sl.scale})`;
          },
        }),
      );
    }, 9000);

    // Welcome circle
    const welcomeWrap = welcomeRef.current;
    if (welcomeWrap) {
      const ww = { opacity: 0 };
      animations.push(
        animate(ww, {
          opacity: 1,
          duration: 1000,
          delay: 10600,
          ease: "out(2)",
          onRender: () => {
            welcomeWrap.style.opacity = ww.opacity;
          },
        }),
      );

      const wtEl = welcomeTextRef.current;
      if (wtEl) {
        const wt = { opacity: 0, ty: 12 };
        animations.push(
          animate(wt, {
            opacity: 1,
            ty: 0,
            duration: 900,
            delay: 11000,
            ease: "out(2)",
            onRender: () => {
              wtEl.style.opacity = wt.opacity;
              wtEl.style.transform = `translateY(${wt.ty}px)`;
            },
          }),
        );
      }

      const inputWrapEl = inputWrapRef.current;
      if (inputWrapEl) {
        const iw = { opacity: 0 };
        animations.push(
          animate(iw, {
            opacity: 1,
            duration: 700,
            delay: 14200,
            ease: "out(2)",
            onRender: () => {
              inputWrapEl.style.opacity = iw.opacity;
            },
          }),
        );
      }

      const lineEl = lineRef.current;
      if (lineEl) {
        const ln = { sx: 0 };
        animations.push(
          animate(ln, {
            sx: 1,
            duration: 1600,
            delay: 14200,
            ease: "out(1.5)",
            onRender: () => {
              lineEl.style.transform = `scaleX(${ln.sx})`;
            },
          }),
        );
      }
    }

    skipIntroRef.current = () => {
      skipIntroRef.current = null;
      animations.forEach((a) => {
        try {
          a.pause();
        } catch (_) {}
      });
      clearTimeout(flickerStart);
      clearTimeout(logoTimeout);
      if (flickerTick) {
        clearInterval(flickerTick);
        flickerTick = null;
      }
      words.forEach((w) => {
        w.style.transition = "opacity 0.25s ease, filter 0.25s ease";
      });
      if (splashRef.current) {
        splashRef.current.style.transition = "opacity 0.25s ease, transform 0.35s ease";
      }
      dockSplashLogo();
      if (slide) {
        slide.style.transition = "opacity 0.3s ease";
        slide.style.opacity = "1";
      }
      if (welcomeRef.current) {
        welcomeRef.current.style.transition = "opacity 0.35s ease 0.1s";
        welcomeRef.current.style.opacity = "1";
      }
      if (welcomeTextRef.current) {
        welcomeTextRef.current.style.transition =
          "opacity 0.35s ease 0.15s, transform 0.35s ease 0.15s";
        welcomeTextRef.current.style.opacity = "1";
        welcomeTextRef.current.style.transform = "translateY(0)";
      }
      if (inputWrapRef.current) {
        inputWrapRef.current.style.transition = "opacity 0.35s ease 0.2s";
        inputWrapRef.current.style.opacity = "1";
      }
      if (lineRef.current) {
        lineRef.current.style.transition = "transform 0.35s ease 0.2s";
        lineRef.current.style.transform = "scaleX(1)";
      }
    };

    return () => {
      skipIntroRef.current = null;
      clearTimeout(flickerStart);
      clearTimeout(logoTimeout);
      if (flickerTick) clearInterval(flickerTick);
      words.forEach((word) => {
        word.style.opacity = "0";
        word.style.filter = "blur(6px)";
        word.style.transform = "translateY(0px)";
        word.classList.remove("no-grid");
      });
      if (splashRef.current) splashRef.current.style.transform = "";
      if (welcomeRef.current) welcomeRef.current.style.opacity = "0";
      if (welcomeTextRef.current) {
        welcomeTextRef.current.style.opacity = "0";
        welcomeTextRef.current.style.transform = "";
      }
      if (whoTextRef.current) {
        whoTextRef.current.style.opacity = "0";
        whoTextRef.current.style.transform = "";
      }
      if (inputWrapRef.current) inputWrapRef.current.style.opacity = "0";
      if (lineRef.current) lineRef.current.style.transform = "scaleX(0)";
      if (slide) slide.style.opacity = "0";
      animations.forEach((a) => a.revert());
    };
  }, []);

  return (
    <div
      className="landing landing--entry"
      onClick={() => skipIntroRef.current?.()}
      onTouchStart={() => skipIntroRef.current?.()}
    >
      <div
        ref={bgSlideRef}
        className="bg-slide"
        style={{
          backgroundImage: `url(${bg.url})`,
          backgroundPosition: bg.position,
          backgroundSize: bg.size,
        }}
      />
      <div className="bg-veil" />
      <HeartbeatGlow circleRef={circleRef} />

      <div
        ref={splashRef}
        className="splash"
        onClick={() => skipIntroRef.current?.()}
      >
        <span className="splash-word" data-word="LUCID">
          LUCID
        </span>
        <span className="splash-word" data-word="SOUND">
          SOUND
        </span>
        <span className="splash-word" data-word="DOMAIN">
          DOMAIN
        </span>
      </div>

      <div ref={welcomeRef} className="welcome-wrap">
        <div ref={diskRef} className="accretion-disk" />
        <div ref={ringRef} className="welcome-ring" />
        <div ref={circleRef} className="welcome-circle">
          <div ref={innerWhiteRef} className="circle-inner-white" />
          <span ref={welcomeTextRef} className="circle-text">
            welcome
          </span>
          <span ref={whoTextRef} className="circle-text" />
        </div>

        <div className="domain-initiated-wrap">
          <span ref={domainTextRef} className="domain-text">
            domain
          </span>
          <span ref={initiatedTextRef} className="initiated-text">
            initiated
          </span>
        </div>

        <div ref={inputWrapRef} className="waitlist-input-wrap">
          <div className="arrival-choice arrival-choice--single">
            <button
              type="button"
              className="arrival-btn arrival-btn--enter"
              onClick={handleEnterDomain}
            >
              enter the domain
            </button>
          </div>
        </div>
      </div>
      <div ref={flashOverlayRef} className="flash-overlay" />
    </div>
  );
}
