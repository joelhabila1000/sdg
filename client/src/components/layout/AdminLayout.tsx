import { useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  CalendarDays,
  ExternalLink,
  FileText,
  FolderKanban,
  Handshake,
  Images,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Newspaper,
  ScrollText,
  Settings,
  Target,
  Upload,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import type { Role } from "../../lib/types";
import { roleLabel } from "../../lib/format";
import { EmptyState, LoadingBlock, buttonCls } from "../ui";

const ALL_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN", "EDITOR", "SDG_COORDINATOR"];
const CONTENT_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN", "EDITOR"];
const ADMIN_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN"];
const SUPER_ROLES: Role[] = ["SUPER_ADMIN"];

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true, roles: ALL_ROLES },
  { to: "/admin/sdgs", label: "SDGs", icon: Target, roles: ALL_ROLES },
  { to: "/admin/projects", label: "Projects", icon: FolderKanban, roles: ALL_ROLES },
  { to: "/admin/publications", label: "Publications", icon: FileText, roles: ALL_ROLES },
  { to: "/admin/news", label: "News", icon: Newspaper, roles: ALL_ROLES },
  { to: "/admin/events", label: "Events", icon: CalendarDays, roles: ALL_ROLES },
  { to: "/admin/partnerships", label: "Partnerships", icon: Handshake, roles: CONTENT_ROLES },
  { to: "/admin/galleries", label: "Galleries", icon: Images, roles: CONTENT_ROLES },
  { to: "/admin/media", label: "Media", icon: Upload, roles: ALL_ROLES },
  { to: "/admin/messages", label: "Messages", icon: Mail, roles: ADMIN_ROLES },
  { to: "/admin/subscribers", label: "Subscribers", icon: Bell, roles: ADMIN_ROLES },
  { to: "/admin/users", label: "Users", icon: Users, roles: SUPER_ROLES },
  { to: "/admin/settings", label: "Site settings", icon: Settings, roles: SUPER_ROLES },
  { to: "/admin/activity", label: "Activity log", icon: ScrollText, roles: ADMIN_ROLES },
  { to: "/admin/account", label: "My account", icon: UserCircle, roles: ALL_ROLES },
];

export const ROLE_GROUPS = { ALL_ROLES, CONTENT_ROLES, ADMIN_ROLES, SUPER_ROLES };

/** Renders children only for the listed roles (client-side hint; the API enforces access). */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return null;
  if (!roles.includes(user.role)) {
    return (
      <div className="container-page py-10">
        <EmptyState
          title="Access restricted"
          message="Your account role does not have permission to view this page. Contact a super administrator if you believe this is a mistake."
        />
      </div>
    );
  }
  return <>{children}</>;
}

export function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50">
        <LoadingBlock label="Checking your session…" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const items = NAV_ITEMS.filter((i) => i.roles.includes(user.role));

  const sidebar = (
    <div className="flex h-full flex-col bg-brand-950 text-brand-100">
      <div className="flex items-center justify-between px-5 py-4">
        <Link to="/admin" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <img src="/acu-logo.png" alt="" className="h-9 w-9" />
          <span className="leading-tight">
            <span className="block font-display text-base font-semibold text-white">ACU SDGs</span>
            <span className="block text-[10px] font-semibold tracking-[0.16em] text-brand-300 uppercase">
              Administration
            </span>
          </span>
        </Link>
        <button
          type="button"
          className="rounded-md p-1 text-brand-200 hover:bg-white/10 lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Administration" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-white/12 text-white"
                  : "text-brand-100/80 hover:bg-white/8 hover:text-white"
              }`
            }
          >
            <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 px-5 py-4 text-xs text-brand-200/70">
        <p className="font-semibold text-brand-100">{user.name}</p>
        <p className="mt-0.5">{roleLabel(user.role)}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">{sidebar}</aside>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/40 lg:hidden"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.2 }}
              className="fixed inset-y-0 left-0 z-50 w-72 lg:hidden"
            >
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="rounded-lg border border-stone-200 p-2 text-stone-700 hover:bg-stone-50 lg:hidden"
                onClick={() => setOpen(true)}
                aria-label="Open navigation"
                aria-expanded={open}
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-stone-900">{user.name}</p>
                <p className="truncate text-xs text-stone-500">{roleLabel(user.role)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/" className={buttonCls("secondary", "sm", "hidden sm:inline-flex")}>
                View website
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => void logout().then(() => { window.location.href = "/admin/login"; })}
                className={buttonCls("ghost", "sm")}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
