import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, ExternalLink, Mail, MapPin, Menu, Phone, X } from "lucide-react";
import { useSite } from "../../contexts/SiteContext";
import { buttonCls } from "../ui";

const NAV = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About" },
  { to: "/goals", label: "Goals" },
  { to: "/projects", label: "Projects" },
  { to: "/research", label: "Research" },
  { to: "/news", label: "News" },
  { to: "/events", label: "Events" },
  { to: "/partnerships", label: "Partners" },
  { to: "/contact", label: "Contact" },
];

function ScrollBehaviour() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      const t = window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
      return () => window.clearTimeout(t);
    }
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname, hash]);
  return null;
}

export function PublicLayout() {
  const { settings } = useSite();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const contact = settings?.contact;
  const general = settings?.general;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <ScrollBehaviour />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[60] focus:rounded-md focus:bg-brand-800 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to main content
      </a>

      {/* Top strip */}
      <div className="bg-brand-950 text-brand-100">
        <div className="container-page flex h-9 items-center justify-between text-xs">
          <span className="truncate font-medium tracking-wide">
            Ajayi Crowther University · Official Sustainable Development Goals Portal
          </span>
          <a
            href={general?.parentWebsite || "https://www.acu.edu.ng"}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-4 hidden shrink-0 items-center gap-1 font-medium hover:text-white sm:inline-flex"
          >
            acu.edu.ng
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="ACU SDG Portal home">
            <img src="/favicon.svg" alt="" className="h-9 w-9" />
            <span className="leading-tight">
              <span className="block font-display text-lg font-semibold tracking-tight text-brand-900">
                ACU SDGs
              </span>
              <span className="block text-[10px] font-semibold tracking-[0.16em] text-stone-500 uppercase">
                Ajayi Crowther University
              </span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                    isActive
                      ? "bg-brand-50 text-brand-800"
                      : "text-stone-600 hover:bg-brand-50/70 hover:text-brand-800"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/goals" className={buttonCls("primary", "sm", "hidden sm:inline-flex")}>
              Explore the 17 Goals
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-50 lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
            >
              {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {open && (
            <motion.nav
              id="mobile-menu"
              aria-label="Mobile"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-stone-200 bg-white lg:hidden"
            >
              <div className="container-page flex flex-col py-3">
                {NAV.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `rounded-lg px-3 py-2.5 text-sm font-medium ${
                        isActive ? "bg-brand-50 text-brand-800" : "text-stone-700 hover:bg-stone-50"
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <Link to="/gallery" className="rounded-lg px-3 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50">
                  Photo Gallery
                </Link>
                <Link to="/goals" className={buttonCls("primary", "md", "mt-3")}>
                  Explore the 17 Goals
                </Link>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-brand-950 text-brand-100">
        <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <img src="/favicon.svg" alt="" className="h-10 w-10" />
              <span className="leading-tight">
                <span className="block font-display text-xl font-semibold text-white">ACU SDGs</span>
                <span className="block text-[10px] font-semibold tracking-[0.16em] text-brand-300 uppercase">
                  Ajayi Crowther University
                </span>
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-brand-100/80">
              {general?.taglineNote ||
                "Official Sustainable Development Goals portal of Ajayi Crowther University, Oyo, Oyo State, Nigeria."}
            </p>
            <a
              href={general?.parentWebsite || "https://www.acu.edu.ng"}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonCls("outlineLight", "sm", "mt-5")}
            >
              Visit acu.edu.ng
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.18em] text-brand-300 uppercase">Explore</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { to: "/about", label: "About ACU SDGs" },
                { to: "/goals", label: "The 17 Sustainable Development Goals" },
                { to: "/projects", label: "Projects & Initiatives" },
                { to: "/research", label: "Research & Publications" },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-brand-100/85 transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.18em] text-brand-300 uppercase">Engage</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { to: "/news", label: "News & Announcements" },
                { to: "/events", label: "Events & Conferences" },
                { to: "/partnerships", label: "Partnerships" },
                { to: "/gallery", label: "Photo Gallery" },
                { to: "/contact", label: "Contact the SDG Office" },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-brand-100/85 transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.18em] text-brand-300 uppercase">Contact</h2>
            <ul className="mt-4 space-y-3 text-sm text-brand-100/85">
              {contact?.address && (
                <li className="flex gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />
                  <span>{contact.address}</span>
                </li>
              )}
              {contact?.email && (
                <li className="flex gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />
                  <a href={`mailto:${contact.email}`} className="hover:text-white">
                    {contact.email}
                  </a>
                </li>
              )}
              {contact?.phone && (
                <li className="flex gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />
                  <a href={`tel:${contact.phone}`} className="hover:text-white">
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact?.officeHours && (
                <li className="flex gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />
                  <span>{contact.officeHours}</span>
                </li>
              )}
              {!contact?.email && !contact?.phone && (
                <li className="text-brand-100/70">
                  SDG Office contact details will be published here once confirmed.
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="container-page flex flex-col items-start justify-between gap-2 py-5 text-xs text-brand-100/70 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Ajayi Crowther University. All rights reserved.</p>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>Content marked “Sample content” is demonstration material pending verification.</span>
              <Link to="/admin" className="font-semibold text-brand-200 hover:text-white">
                Staff login
              </Link>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
