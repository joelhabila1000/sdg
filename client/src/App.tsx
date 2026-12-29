import { Suspense, lazy } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { PublicLayout } from "./components/layout/PublicLayout";
import { AdminLayout, ROLE_GROUPS, RequireRole } from "./components/layout/AdminLayout";
import { HomePage } from "./pages/public/HomePage";
import { LoadingBlock } from "./components/ui";

// Public pages (lazy)
const AboutPage = lazy(() => import("./pages/public/AboutPage").then((m) => ({ default: m.AboutPage })));
const GoalsPage = lazy(() => import("./pages/public/GoalsPage").then((m) => ({ default: m.GoalsPage })));
const GoalDetailPage = lazy(() => import("./pages/public/GoalDetailPage").then((m) => ({ default: m.GoalDetailPage })));
const ProjectsPage = lazy(() => import("./pages/public/ProjectsPage").then((m) => ({ default: m.ProjectsPage })));
const ProjectDetailPage = lazy(() => import("./pages/public/ProjectDetailPage").then((m) => ({ default: m.ProjectDetailPage })));
const ResearchPage = lazy(() => import("./pages/public/ResearchPage").then((m) => ({ default: m.ResearchPage })));
const PublicationDetailPage = lazy(() => import("./pages/public/PublicationDetailPage").then((m) => ({ default: m.PublicationDetailPage })));
const NewsPage = lazy(() => import("./pages/public/NewsPage").then((m) => ({ default: m.NewsPage })));
const NewsDetailPage = lazy(() => import("./pages/public/NewsDetailPage").then((m) => ({ default: m.NewsDetailPage })));
const EventsPage = lazy(() => import("./pages/public/EventsPage").then((m) => ({ default: m.EventsPage })));
const EventDetailPage = lazy(() => import("./pages/public/EventDetailPage").then((m) => ({ default: m.EventDetailPage })));
const PartnershipsPage = lazy(() => import("./pages/public/PartnershipsPage").then((m) => ({ default: m.PartnershipsPage })));
const GalleryPage = lazy(() => import("./pages/public/GalleryPage").then((m) => ({ default: m.GalleryPage })));
const ContactPage = lazy(() => import("./pages/public/ContactPage").then((m) => ({ default: m.ContactPage })));
const SearchPage = lazy(() => import("./pages/public/SearchPage").then((m) => ({ default: m.SearchPage })));
const NotFoundPage = lazy(() => import("./pages/public/NotFoundPage").then((m) => ({ default: m.NotFoundPage })));
const ForgotPasswordPage = lazy(() => import("./pages/public/ForgotPasswordPage").then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import("./pages/public/ResetPasswordPage").then((m) => ({ default: m.ResetPasswordPage })));

// Admin pages (lazy)
const AdminLoginPage = lazy(() => import("./pages/admin/AdminLoginPage").then((m) => ({ default: m.AdminLoginPage })));
const AdminOverviewPage = lazy(() => import("./pages/admin/AdminOverviewPage").then((m) => ({ default: m.AdminOverviewPage })));
const AdminSdgsPage = lazy(() => import("./pages/admin/AdminSdgsPage").then((m) => ({ default: m.AdminSdgsPage })));
const AdminProjectsPage = lazy(() => import("./pages/admin/AdminLists").then((m) => ({ default: m.AdminProjectsPage })));
const AdminPublicationsPage = lazy(() => import("./pages/admin/AdminLists").then((m) => ({ default: m.AdminPublicationsPage })));
const AdminNewsPage = lazy(() => import("./pages/admin/AdminLists").then((m) => ({ default: m.AdminNewsPage })));
const AdminEventsPage = lazy(() => import("./pages/admin/AdminLists").then((m) => ({ default: m.AdminEventsPage })));
const AdminPartnershipsPage = lazy(() => import("./pages/admin/AdminLists").then((m) => ({ default: m.AdminPartnershipsPage })));
const AdminGalleriesPage = lazy(() => import("./pages/admin/AdminLists").then((m) => ({ default: m.AdminGalleriesPage })));
const ProjectFormPage = lazy(() => import("./pages/admin/ProjectFormPage").then((m) => ({ default: m.ProjectFormPage })));
const PublicationFormPage = lazy(() => import("./pages/admin/PublicationFormPage").then((m) => ({ default: m.PublicationFormPage })));
const NewsFormPage = lazy(() => import("./pages/admin/NewsFormPage").then((m) => ({ default: m.NewsFormPage })));
const EventFormPage = lazy(() => import("./pages/admin/EventFormPage").then((m) => ({ default: m.EventFormPage })));
const PartnershipFormPage = lazy(() => import("./pages/admin/PartnershipFormPage").then((m) => ({ default: m.PartnershipFormPage })));
const GalleryFormPage = lazy(() => import("./pages/admin/GalleryFormPage").then((m) => ({ default: m.GalleryFormPage })));
const AdminMediaPage = lazy(() => import("./pages/admin/AdminMediaPage").then((m) => ({ default: m.AdminMediaPage })));
const AdminMessagesPage = lazy(() => import("./pages/admin/AdminMessagesPage").then((m) => ({ default: m.AdminMessagesPage })));
const AdminSubscribersPage = lazy(() => import("./pages/admin/AdminSubscribersPage").then((m) => ({ default: m.AdminSubscribersPage })));
const AdminUsersPage = lazy(() => import("./pages/admin/AdminUsersPage").then((m) => ({ default: m.AdminUsersPage })));
const AdminSettingsPage = lazy(() => import("./pages/admin/AdminSettingsPage").then((m) => ({ default: m.AdminSettingsPage })));
const AdminActivityPage = lazy(() => import("./pages/admin/AdminActivityPage").then((m) => ({ default: m.AdminActivityPage })));
const AdminAccountPage = lazy(() => import("./pages/admin/AdminAccountPage").then((m) => ({ default: m.AdminAccountPage })));

const { CONTENT_ROLES, ADMIN_ROLES, SUPER_ROLES } = ROLE_GROUPS;

function LazyBoundary() {
  return (
    <Suspense fallback={<LoadingBlock label="Loading…" />}>
      <Outlet />
    </Suspense>
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route element={<LazyBoundary />}>
          <Route path="about" element={<AboutPage />} />
          <Route path="goals" element={<GoalsPage />} />
          <Route path="goals/:slug" element={<GoalDetailPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:slug" element={<ProjectDetailPage />} />
          <Route path="research" element={<ResearchPage />} />
          <Route path="research/:id" element={<PublicationDetailPage />} />
          <Route path="news" element={<NewsPage />} />
          <Route path="news/:slug" element={<NewsDetailPage />} />
          <Route path="events" element={<EventsPage />} />
          <Route path="events/:slug" element={<EventDetailPage />} />
          <Route path="partnerships" element={<PartnershipsPage />} />
          <Route path="gallery" element={<GalleryPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>

      <Route element={<LazyBoundary />}>
        <Route path="/admin/login" element={<AdminLoginPage />} />
      </Route>

      <Route path="/admin" element={<AdminLayout />}>
        <Route element={<LazyBoundary />}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="sdgs" element={<AdminSdgsPage />} />

          <Route path="projects" element={<AdminProjectsPage />} />
          <Route path="projects/new" element={<ProjectFormPage />} />
          <Route path="projects/:id/edit" element={<ProjectFormPage />} />

          <Route path="publications" element={<AdminPublicationsPage />} />
          <Route path="publications/new" element={<PublicationFormPage />} />
          <Route path="publications/:id/edit" element={<PublicationFormPage />} />

          <Route path="news" element={<AdminNewsPage />} />
          <Route path="news/new" element={<NewsFormPage />} />
          <Route path="news/:id/edit" element={<NewsFormPage />} />

          <Route path="events" element={<AdminEventsPage />} />
          <Route path="events/new" element={<EventFormPage />} />
          <Route path="events/:id/edit" element={<EventFormPage />} />

          <Route
            path="partnerships"
            element={
              <RequireRole roles={CONTENT_ROLES}>
                <AdminPartnershipsPage />
              </RequireRole>
            }
          />
          <Route
            path="partnerships/new"
            element={
              <RequireRole roles={CONTENT_ROLES}>
                <PartnershipFormPage />
              </RequireRole>
            }
          />
          <Route
            path="partnerships/:id/edit"
            element={
              <RequireRole roles={CONTENT_ROLES}>
                <PartnershipFormPage />
              </RequireRole>
            }
          />

          <Route
            path="galleries"
            element={
              <RequireRole roles={CONTENT_ROLES}>
                <AdminGalleriesPage />
              </RequireRole>
            }
          />
          <Route
            path="galleries/new"
            element={
              <RequireRole roles={CONTENT_ROLES}>
                <GalleryFormPage />
              </RequireRole>
            }
          />
          <Route
            path="galleries/:id/edit"
            element={
              <RequireRole roles={CONTENT_ROLES}>
                <GalleryFormPage />
              </RequireRole>
            }
          />

          <Route path="media" element={<AdminMediaPage />} />

          <Route
            path="messages"
            element={
              <RequireRole roles={ADMIN_ROLES}>
                <AdminMessagesPage />
              </RequireRole>
            }
          />
          <Route
            path="subscribers"
            element={
              <RequireRole roles={ADMIN_ROLES}>
                <AdminSubscribersPage />
              </RequireRole>
            }
          />
          <Route
            path="users"
            element={
              <RequireRole roles={SUPER_ROLES}>
                <AdminUsersPage />
              </RequireRole>
            }
          />
          <Route
            path="settings"
            element={
              <RequireRole roles={SUPER_ROLES}>
                <AdminSettingsPage />
              </RequireRole>
            }
          />
          <Route
            path="activity"
            element={
              <RequireRole roles={ADMIN_ROLES}>
                <AdminActivityPage />
              </RequireRole>
            }
          />
          <Route path="account" element={<AdminAccountPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
