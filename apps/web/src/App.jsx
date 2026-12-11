import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
const PORTAL_START_LABEL = "8:00 PM";
const PORTAL_FINAL_ARRIVAL_LABEL = "8:45 PM";
const PORTAL_END_LABEL = "12:00 AM";
const PORTAL_DATE_PENDING_COPY = "next date opening soon";
const UPCOMING_DATE_PENDING_COPY = "more soon";
// 2027 portal calendar. Add dates/guests here as they're confirmed.
const PORTAL_CALENDAR = [
  { date: "2027-01-15", guest: "Day Astro" },
  { date: "2027-02-12", guest: "BROKE LEG" },
];
const UPCOMING_PORTAL_LIMIT = 2;

function todayIso() {
  return new Date().toLocaleDateString("en-CA", { timeZone: PORTAL_TIME_ZONE });
}

function upcomingFromCalendar(nextDate) {
  const after = nextDate && nextDate > todayIso() ? nextDate : todayIso();
  return PORTAL_CALENDAR.filter((p) => p.date > after && p.date !== nextDate)
    .slice(0, UPCOMING_PORTAL_LIMIT);
}

const PUBLIC_CALENDAR_LOCATION = "Location shared on Partiful";
const CALENDAR_DESCRIPTION =
  "The next portal opens. Arrival details are shared with confirmed guests. lucidsounddomain.com";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const DOMAIN_CORE_LINE =
  "an intimate, deep listening sound series";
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
  const [nextPortalPartifulUrl, setNextPortalPartifulUrl] = useState(null);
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
          nextPortalPartifulUrl,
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
          setNextPortalPartifulUrl(nextPortalPartifulUrl ?? null);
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
          nextPortalPartifulUrl={nextPortalPartifulUrl}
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
  { id: "domain", label: "About" },
  { id: "flow", label: "Program" },
  { id: "contact", label: "Selectors" },
  { id: "archive", label: "Archive" },
  { id: "contribute", label: "Gatherings" },
];

function Home({
  referralCode,
  onSubscribed,
  nextPortalDate,
  upcomingPortalDate,
  nextPortalGuest,
  nextPortalPartifulUrl,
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
  // Calendar matches the Program panel's height (no cropping): publish it as a CSS var.
  useEffect(() => {
    const side = document.querySelector(".j-program-side");
    const cols = document.querySelector(".j-program-cols");
    if (!side || !cols || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => cols.style.setProperty("--prog-h", `${side.offsetHeight}px`));
    ro.observe(side);
    return () => ro.disconnect();
  }, []);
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

  // Logo rides with the page scroll instead of floating over content.
  const logoRef = useRef(null);
  useEffect(() => {
    const onScroll = (e) => {
      const el = pageRef.current;
      if (!el || e.target !== el || !logoRef.current) return;
      logoRef.current.style.transform = `translate(-50%, ${-el.scrollTop}px)`;
    };
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", onScroll, { capture: true });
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

      {/* ── Logo — sits at the top of the page and scrolls away with it; tap for the landing page ── */}
      <button
        type="button"
        ref={logoRef}
        className={`home-logo${logoVisible ? " is-visible" : ""}`}
        onClick={() => goToPage("home")}
        aria-label="Back to the landing page"
      >
        <span className="home-logo-word">LUCID</span>
        <span className="home-logo-word">SOUND</span>
        <span className="home-logo-word">DOMAIN</span>
      </button>

      <PageTabs page={page} onSelect={goToPage} navReady={navReady} />


      {/* ── First viewport ── */}
      <div
        className={`home-first-view${contentReady ? " is-entered" : ""}`}
        data-section="home"
      >
        <div className="home-center">
          <p className="home-regulation-title">Regulation</p>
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
          <p className="home-next-label">next portal opening</p>
          <p className="home-next-date">
            {nextPortalDate
              ? fmtPortalDate(nextPortalDate)
              : PORTAL_DATE_PENDING_COPY}
          </p>
          <p className="home-next-time">
            {PORTAL_START_LABEL} – {PORTAL_END_LABEL}
          </p>
          {nextPortalGuest && (
            <p className="home-next-guest"><span className="guest-w">w/</span><span className="guest-name">{nextPortalGuest}</span></p>
          )}
          <PartifulRsvp url={nextPortalDate ? nextPortalPartifulUrl : null} />
          <p className="home-upcoming-title">Upcoming portals</p>
          {(() => {
            const fromCalendar = upcomingFromCalendar(nextPortalDate);
            const list = fromCalendar.length
              ? fromCalendar
              : upcomingPortalDate
                ? [{ date: upcomingPortalDate, guest: upcomingPortalGuest }]
                : [];
            if (!list.length) {
              return <p className="home-upcoming-date">{UPCOMING_DATE_PENDING_COPY}</p>;
            }
            return list.map((p) => (
              <div key={p.date} className="home-upcoming-item">
                <p className="home-upcoming-date">{fmtPortalDate(p.date)}</p>
                {p.guest && (
                  <p className="home-upcoming-guest"><span className="guest-w">w/</span><span className="guest-name">{p.guest}</span></p>
                )}
              </div>
            ));
          })()}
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
              <div className="j-first-screen">
              <div className="j-domain-text">
                <h2 className="j-animate j-section-heading">About</h2>
                <p className="j-animate j-domain-intro">
                  The Lucid Sound Domain was born from a desire to regulate
                  and de-stimulate.
                </p>
                <p className="j-animate j-domain-intro">
                  Yet many of us find our way to bodily and spiritual
                  regulation through sound. Experimental, hypnotic,
                  reality-altering frequencies experienced in the company of
                  others who listen with an open mind.
                </p>
                <p className="j-animate j-domain-intro">
                  This series creates space for both. A cozy, intimate room
                  meant for connection and the experiences we share together.
                </p>
                <p className="j-animate j-domain-disclaimer">
                  <span className="j-highlight">
                    Help protect the listening experience. Arrive before
                    8:45pm. Voices low and phones away from 9-10pm.
                  </span>
                </p>
              </div>
              <div className="squiggle-gap"><SquiggleArrow /></div>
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
            <div className="j-program-cols">
            <video
              className="j-animate j-program-video"
              src="/program-calendar.mp4"
              autoPlay
              muted
              playsInline
              aria-label="2027 portal calendar"
            />
            <div className="j-first-screen">
            <div className="j-program-side">
            <h2 className="j-animate j-section-heading">Program</h2>
            <div className="j-animate j-attend-schedule">
              <p className="j-attend-slot">{PORTAL_START_LABEL} · Arrival</p>
              <p className="j-attend-note">
                Settle into the space.
              </p>
              <p className="j-attend-slot">
                {PORTAL_FINAL_ARRIVAL_LABEL} · Final Arrival
              </p>
              <p className="j-attend-note">
                The listening domain will be sealed from <span style={{ whiteSpace: "nowrap" }}>9:00-10:00 PM.</span><br />No late entry.
              </p>
              <p className="j-attend-slot">
                {artist1Name
                  ? `9:00 PM · Regulation w/ ${artist1Name}`
                  : "9:00 PM · Regulation"}
              </p>
              <p className="j-attend-note">Deep listening.</p>
              <p className="j-attend-slot">10:00 PM · Break</p>
              <p className="j-attend-note">
                Tea, snacks and settle.
              </p>
              <p className="j-attend-slot">10:30 PM · Release w/ Trytab</p>
            </div>
            </div>
            <div className="squiggle-gap"><SquiggleArrow /></div>
            </div>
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
            <p className="j-animate j-section-copy">
              The Lucid Sound Domain is built on the trust of the people who
              gather within it.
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
      {/* ── Sign-off: the dancers above "remain present", at the end of every page's scroll ── */}
      <div
        className={`page-signoff${navReady ? " is-entered" : ""}`}
        aria-label="remain present"
      >
        <span className="page-signoff-mark" aria-hidden="true" />
        <p className="page-signoff-text">remain present</p>
      </div>
      <MobileTimeline active={active} pageRef={pageRef} navReady={navReady} />

      {/* ── Artist statement + footer — snaps as its own final screen ── */}
      <div id="j-outro" className="j-outro">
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

      {open &&
        createPortal(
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
          ,
          document.body,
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

// Hand-drawn arrow that loops its way down from the writing to the picture (phones only).
function SquiggleArrow() {
  const ref = useRef(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || drawn) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setDrawn(true);
          io.disconnect();
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [drawn]);
  return (
    <svg
      ref={ref}
      className={`squiggle-arrow${drawn ? " is-drawn" : ""}`}
      viewBox="0 0 120 260"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        className="squiggle-arrow-line"
        pathLength="1"
        d="M60 4 C 96 18, 98 52, 66 58 C 34 64, 30 34, 54 34 C 82 34, 92 74, 58 96 C 26 118, 22 140, 52 146 C 84 152, 86 122, 64 122 C 38 122, 30 160, 62 182 C 88 200, 70 222, 60 248"
      />
      <path className="squiggle-arrow-head" pathLength="1" d="M46 234 L60 252 L74 234" />
    </svg>
  );
}

// Photos used around the site, also shown in the archive reel.
const SITE_PHOTOS = [
  "/bg-1-sky.jpg",
  "/bg-2-disco.jpg",
  "/bg-3-red.jpg",
  "/soundsystem-boundary.jpg",
  "/artist-statement.jpg",
  "/trytab-movementlog.jpeg",
  "/dj-past-1.jpg",
  "/dj-past-2.jpg",
  "/dj-past-3.jpg",
].map((url) => ({ id: `site:${url}`, url, caption: null }));

function ArchiveSection() {
  const [photos, setPhotos] = useState([]);
  const [videos, setVideos] = useState([]);
  const [zoomPhoto, setZoomPhoto] = useState(null);
  const [zoomVideo, setZoomVideo] = useState(null);

  useEffect(() => {
    Promise.all([
      apiGetArchive().catch(() => ({})),
      apiGetSettings().catch(() => ({})),
    ]).then(([archive, settings]) => {
      const artistPhotos = [settings?.artist1PhotoUrl]
        .filter(Boolean)
        .map((url) => ({ id: `artist:${url}`, url, caption: null }));
      const seen = new Set();
      const fresh = (ph) => {
        if (seen.has(ph.url)) return false;
        seen.add(ph.url);
        return true;
      };
      const uploaded = (archive?.photos ?? []).filter(fresh);
      const extras = [...artistPhotos, ...SITE_PHOTOS].filter(fresh);
      // Spread the site/artist photos evenly between the uploaded ones.
      const all = [];
      const total = uploaded.length + extras.length;
      let u = 0;
      let x = 0;
      for (let i = 0; i < total; i++) {
        const wantExtra = x < extras.length && (u >= uploaded.length || (x + 1) / (extras.length + 1) <= (u + 1) / (uploaded.length + 1));
        all.push(wantExtra ? extras[x++] : uploaded[u++]);
      }
      setPhotos(all);
      setVideos(archive?.videos ?? []);
    });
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
          <PolaroidReel photos={photos} onPhotoClick={setZoomPhoto} />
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

// Archive: polaroids drifting slowly past in an endless strip.
// Drag/swipe or use ‹ › to slide through; hover pauses the drift; tap to look closer.
function PolaroidReel({ photos, onPhotoClick }) {
  const base = [];
  while (base.length < Math.max(8, photos.length)) base.push(...photos);
  const strip = [...base, ...base];

  const trackRef = useRef(null);
  const st = useRef({ x: 0, target: null, paused: false, drag: null, moved: 0 });

  useEffect(() => {
    const reduce = prefersReducedMotion();
    let raf;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(64, now - last);
      last = now;
      const s = st.current;
      const track = trackRef.current;
      if (track) {
        const half = track.scrollWidth / 2 || 1;
        if (s.target != null) {
          const diff = s.target - s.x;
          s.x += diff * Math.min(1, dt / 120);
          if (Math.abs(diff) < 0.5) { s.x = s.target; s.target = null; }
        } else if (!s.paused && !s.drag && !reduce) {
          s.x += dt * 0.03; // ~30px a second
        }
        // wrap seamlessly
        if (s.x >= half) { s.x -= half; if (s.target != null) s.target -= half; }
        if (s.x < 0) { s.x += half; if (s.target != null) s.target += half; }
        track.style.transform = `translate3d(${-s.x}px,0,0)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const step = (dir) => {
    const s = st.current;
    const card = trackRef.current?.firstElementChild;
    const w = card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(card).marginRight || 0) : 260;
    s.target = (s.target ?? s.x) + dir * w;
  };

  const onPointerDown = (e) => {
    const s = st.current;
    s.drag = { startX: e.clientX, startOffset: s.x, id: e.pointerId };
    s.moved = 0;
    s.target = null;
  };
  const onPointerMove = (e) => {
    const s = st.current;
    if (!s.drag) return;
    const dx = e.clientX - s.drag.startX;
    s.moved = Math.max(s.moved, Math.abs(dx));
    if (s.moved > 6 && !e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    s.x = s.drag.startOffset - dx;
  };
  const endDrag = () => { st.current.drag = null; };

  return (
    <div className="j-animate polaroid-reel-wrap">
      <button type="button" className="photo-book-nav polaroid-reel-nav" onClick={() => step(-1)} aria-label="previous photos">‹</button>
      <div
        className="polaroid-reel"
        aria-label="archive photos"
        tabIndex={0}
        onMouseEnter={() => { st.current.paused = true; }}
        onMouseLeave={() => { st.current.paused = false; endDrag(); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="polaroid-reel-track" ref={trackRef}>
          {strip.map((ph, i) => (
            <button
              type="button"
              key={`${ph.id}-${i}`}
              className="polaroid polaroid-reel-item"
              style={{ "--tilt": `${-4 + scatterRand(i % base.length, 3) * 8}deg` }}
              onClick={() => { if (st.current.moved < 6) onPhotoClick?.(ph); }}
              aria-hidden={i >= base.length ? "true" : undefined}
              tabIndex={i >= base.length ? -1 : 0}
            >
              <img src={ph.url} alt={ph.caption || "archive photo"} draggable={false} />
              {ph.caption && <span className="polaroid-caption">{ph.caption}</span>}
            </button>
          ))}
        </div>
      </div>
      <button type="button" className="photo-book-nav polaroid-reel-nav" onClick={() => step(1)} aria-label="next photos">›</button>
    </div>
  );
}

function portalCalDates(isoDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate || "")) return null;
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = `${String(year).padStart(4, "0")}${String(month).padStart(2, "0")}${String(day).padStart(2, "0")}`;
  // Ends at midnight, i.e. 00:00 the next day.
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  const nextDate = `${next.getUTCFullYear()}${String(next.getUTCMonth() + 1).padStart(2, "0")}${String(next.getUTCDate()).padStart(2, "0")}`;
  return {
    start: `${date}T200000`,
    end: `${nextDate}T000000`,
  };
}

function escapeIcsText(value) {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\n/g, "\\n");
}

// ── RSVP lives on Partiful; the location goes out with the confirmation ──
function PartifulRsvp({ url }) {
  if (!url) return null;
  return (
    <div className="partiful-rsvp">
      <a
        className="partiful-rsvp-btn"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
      >
        <span className="partiful-rsvp-text">rsvp</span>
      </a>
    </div>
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
  const [email, setEmail] = useState("");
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
    isEmailValid(email) && status !== "sending";

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    setStatus("sending");
    try {
      const { referralCode, status: joinStatus } = await apiJoinWaitlist({
        // The list still keys on a name; the email's local part stands in.
        name: email.trim().split("@")[0],
        contact: email.trim(),
        referredBy: inboundRefName || undefined,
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
        If you&apos;d like to share this experience with a friend, invite them next time! To hear from us,
      </p>
      <input
        className="j-subscribe-input"
        type="email"
        placeholder="email address"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button
        type="submit"
        className="partiful-rsvp-btn j-subscribe-btn"
        disabled={!canSubmit}
      >
        <span className="partiful-rsvp-text">
          {status === "sending" ? "sending" : "join"}
        </span>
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
  const diskRef = useRef(null);
  const ringRef = useRef(null);
  const circleRef = useRef(null);
  const innerWhiteRef = useRef(null);
  const domainTextRef = useRef(null);
  const initiatedTextRef = useRef(null);
  const flashOverlayRef = useRef(null);

  // ── Enter: the name strobes while "domain / initiated" rises, then white ──
  function handlePowerPress() {
    if (prefersReducedMotion()) {
      onHome();
      return;
    }

    // 1 — everything but the portal and the name fades away
    const fadeEls = [
      bgSlideRef.current,
      diskRef.current,
      ringRef.current,
    ].filter(Boolean);

    fadeEls.forEach((el) => {
      const s = { o: parseFloat(el.style.opacity || "1") };
      animate(s, {
        o: 0,
        duration: 700,
        ease: "out(2)",
        onRender: () => {
          el.style.opacity = s.o;
        },
      });
    });

    // 2 — the name strobes out inside the portal
    const words = [...document.querySelectorAll(".splash-word")];
    words.forEach((word) => {
      word.classList.add("no-grid");
      word.style.filter = "none";
      word.style.transition = "none"; // a skip leaves a fade on; the strobe must cut
    });
    const born = performance.now();
    const tick = setInterval(() => {
      words.forEach((word) => {
        word.style.opacity = Math.random() > 0.5 ? "1" : "0";
      });
      if (performance.now() - born >= 900) {
        clearInterval(tick);
        words.forEach((word) => {
          word.style.opacity = "0";
        });
      }
    }, 20);

    // 3 — "domain" then "initiated" rise under the portal during the strobe
    [
      [domainTextRef.current, 150],
      [initiatedTextRef.current, 550],
    ].forEach(([el, delay]) => {
      if (!el) return;
      const s = { o: 0, ty: 14 };
      animate(s, {
        o: 1,
        ty: 0,
        duration: 700,
        delay,
        ease: "out(2)",
        onRender: () => {
          el.style.opacity = s.o;
          el.style.transform = `translateY(${s.ty}px)`;
        },
      });
    });

    // 4 — white blooms inside the portal
    const inner = innerWhiteRef.current;
    if (inner) {
      const s = { o: 0 };
      animate(s, {
        o: 1,
        duration: 1400,
        delay: 1000,
        ease: "out(3)",
        onRender: () => {
          inner.style.opacity = s.o;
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
        delay: 2400,
        ease: "in(2)",
        onRender: () => {
          flashEl.style.opacity = s.o;
        },
      });
    }

    // 6 — the first page, after holding white for a beat
    setTimeout(onHome, 3300);
  }

  // ── Intro: portal → the name inside it → activation, no button ──
  useEffect(() => {
    const words = [...document.querySelectorAll(".splash-word")];
    const slide = bgSlideRef.current;
    const welcomeWrap = welcomeRef.current;
    const animations = [];
    const timers = [];
    let activated = false;

    const activate = () => {
      if (activated) return;
      activated = true;
      skipIntroRef.current = null;
      handlePowerPress();
    };

    if (DEV_SKIP_INTRO || prefersReducedMotion()) {
      onHome();
      return;
    }

    if (slide) slide.style.opacity = "0";
    if (welcomeWrap) welcomeWrap.style.opacity = "0";
    words.forEach((word) => {
      word.style.opacity = "0";
      word.style.filter = "blur(6px)";
    });

    // 1 — the photo and the portal arrive together
    if (slide) {
      const sp = { o: 0 };
      animations.push(
        animate(sp, {
          o: 1,
          duration: 3000,
          ease: "out(2)",
          onRender: () => {
            slide.style.opacity = sp.o;
          },
        }),
      );
    }
    if (welcomeWrap) {
      const ww = { o: 0 };
      animations.push(
        animate(ww, {
          o: 1,
          duration: 1400,
          delay: 200,
          ease: "out(2)",
          onRender: () => {
            welcomeWrap.style.opacity = ww.o;
          },
        }),
      );
    }

    // 2 — LUCID / SOUND / DOMAIN build in, inside the portal
    const NAME_START = 1500;
    const STAGGER = 550;
    const BUILD = 2000;
    words.forEach((word, i) => {
      const s = { opacity: 0, blur: 6 };
      animations.push(
        animate(s, {
          opacity: 1,
          blur: 0,
          duration: BUILD,
          delay: NAME_START + i * STAGGER,
          ease: "out(2)",
          onRender: () => {
            word.style.opacity = s.opacity;
            // Any filter, even blur(0px), clips the glow to the word's box.
            word.style.filter = s.blur > 0.05 ? `blur(${s.blur}px)` : "none";
          },
        }),
      );
    });

    // 3 — hold the name a beat, then the domain activates on its own
    timers.push(
      setTimeout(activate, NAME_START + 2 * STAGGER + BUILD + 1000),
    );

    // A tap skips ahead to the activation
    skipIntroRef.current = () => {
      animations.forEach((a) => {
        try {
          a.pause();
        } catch (_) {}
      });
      timers.forEach(clearTimeout);
      if (slide) slide.style.opacity = "1";
      if (welcomeWrap) welcomeWrap.style.opacity = "1";
      words.forEach((w) => {
        w.style.opacity = "1";
        w.style.filter = "none";
      });
      activate();
    };

    return () => {
      skipIntroRef.current = null;
      timers.forEach(clearTimeout);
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

      <div ref={welcomeRef} className="welcome-wrap">
        <div ref={diskRef} className="accretion-disk" />
        <div ref={ringRef} className="welcome-ring" />
        <div ref={circleRef} className="welcome-circle">
          <div ref={innerWhiteRef} className="circle-inner-white" />
          <div ref={splashRef} className="splash splash--in-portal">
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
        </div>

        <div className="domain-initiated-wrap">
          <span ref={domainTextRef} className="domain-text">
            domain
          </span>
          <span ref={initiatedTextRef} className="initiated-text">
            initiated
          </span>
        </div>
      </div>
      <div ref={flashOverlayRef} className="flash-overlay" />
    </div>
  );
}
