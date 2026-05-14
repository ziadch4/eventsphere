import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout.jsx";
import LoadingSpinner from "./components/common/LoadingSpinner.jsx";
import ProtectedRoute from "./components/common/ProtectedRoute.jsx";
import ErrorBoundary from "./components/common/ErrorBoundary.jsx";

const LandingPage = lazy(() => import("./pages/shared/LandingPage.jsx"));
const EventsPage = lazy(() => import("./pages/shared/EventsPage.jsx"));
const SearchResultsPage = lazy(() => import("./pages/shared/SearchResultsPage.jsx"));
const EventDetailsPage = lazy(() => import("./pages/shared/EventDetailsPage.jsx"));
const SignupPage = lazy(() => import("./pages/auth/SignupPage.jsx"));
const LoginPage = lazy(() => import("./pages/auth/LoginPage.jsx"));
const BookingPage = lazy(() => import("./pages/attendee/BookingPage.jsx"));
const BookingConfirmationPage = lazy(() => import("./pages/attendee/BookingConfirmationPage.jsx"));
const MyTicketsPage = lazy(() => import("./pages/attendee/MyTicketsPage.jsx"));
const FavoritesPage = lazy(() => import("./pages/attendee/FavoritesPage.jsx"));
const ProfilePage = lazy(() => import("./pages/attendee/ProfilePage.jsx"));
const BookingsPage = lazy(() => import("./pages/attendee/BookingsPage.jsx"));
const NotificationsPage = lazy(() => import("./pages/attendee/NotificationsPage.jsx"));
const FeedbackPage = lazy(() => import("./pages/attendee/FeedbackPage.jsx"));
const AttendeeDashboardPage = lazy(() => import("./pages/attendee/AttendeeDashboardPage.jsx"));
const OrganizerDashboardPage = lazy(() => import("./pages/organizer/OrganizerDashboardPage.jsx"));
const EventFormPage = lazy(() => import("./pages/organizer/EventFormPage.jsx"));
const ManageTicketTypesPage = lazy(() => import("./pages/organizer/ManageTicketTypesPage.jsx"));
const ManageStaffPage = lazy(() => import("./pages/organizer/ManageStaffPage.jsx"));
const ManageVendorsPage = lazy(() => import("./pages/organizer/ManageVendorsPage.jsx"));
const ManageSchedulePage = lazy(() => import("./pages/organizer/ManageSchedulePage.jsx"));
const ManageRegistrationsPage = lazy(() => import("./pages/organizer/ManageRegistrationsPage.jsx"));
const SendMessagePage = lazy(() => import("./pages/organizer/SendMessagePage.jsx"));
const QRScannerPage = lazy(() => import("./pages/organizer/QRScannerPage.jsx"));
const EventReportsPage = lazy(() => import("./pages/organizer/EventReportsPage.jsx"));
const OrganizerSettingsPage = lazy(() => import("./pages/organizer/OrganizerSettingsPage.jsx"));
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage.jsx"));
const HostDashboardPage = lazy(() => import("./pages/host/HostDashboardPage.jsx"));
const OrganizationRegistrationPage = lazy(() => import("./pages/organizer/OrganizationRegistrationPage.jsx"));
const ForgotPasswordPage = lazy(() => import("./pages/auth/ForgotPasswordPage.jsx"));
const ResetPasswordPage = lazy(() => import("./pages/auth/ResetPasswordPage.jsx"));
const NotFoundPage = lazy(() => import("./pages/shared/NotFoundPage.jsx"));
const VerifyTicketPage = lazy(() => import("./pages/shared/VerifyTicketPage.jsx"));

export default function App() {
  return (
    <ErrorBoundary>
    <AppLayout>
      <Suspense fallback={<LoadingSpinner label="Loading page..." />}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/search" element={<SearchResultsPage />} />
          <Route path="/events/:id" element={<EventDetailsPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify" element={<VerifyTicketPage />} />

          {/* All authenticated users */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<AttendeeDashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/register-organization" element={<OrganizationRegistrationPage />} />
          </Route>

          {/* Attendee-only routes */}
          <Route element={<ProtectedRoute roles={["attendee", "host", "admin"]} />}>
            <Route path="/book/:eventId" element={<BookingPage />} />
            <Route path="/booking-confirmation" element={<BookingConfirmationPage />} />
            <Route path="/my-tickets" element={<MyTicketsPage />} />
            <Route path="/bookings" element={<BookingsPage />} />
            <Route path="/feedback/:eventId" element={<FeedbackPage />} />
          </Route>

          {/* Favorites - attendees and hosts (not organizations) */}
          <Route element={<ProtectedRoute roles={["attendee", "host", "admin"]} />}>
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/saved-events" element={<Navigate to="/favorites" replace />} />
          </Route>

          {/* Organization routes */}
          <Route element={<ProtectedRoute roles={["organization", "admin"]} />}>
            <Route path="/organizer/dashboard" element={<OrganizerDashboardPage />} />
            <Route path="/organizer/events/new" element={<EventFormPage />} />
            <Route path="/organizer/events/:id/edit" element={<EventFormPage />} />
            <Route path="/organizer/events/:eventId/ticket-types" element={<ManageTicketTypesPage />} />
            <Route path="/organizer/events/:eventId/staff" element={<ManageStaffPage />} />
            <Route path="/organizer/events/:eventId/vendors" element={<ManageVendorsPage />} />
            <Route path="/organizer/events/:eventId/schedule" element={<ManageSchedulePage />} />
            <Route path="/organizer/events/:eventId/registrations" element={<ManageRegistrationsPage />} />
            <Route path="/organizer/events/:eventId/message" element={<SendMessagePage />} />
            <Route path="/organizer/events/:eventId/checkin" element={<QRScannerPage />} />
            <Route path="/organizer/events/:eventId/reports" element={<EventReportsPage />} />
            <Route path="/organizer/settings" element={<OrganizerSettingsPage />} />
          </Route>

          {/* Host routes */}
          <Route element={<ProtectedRoute roles={["host", "organization", "admin"]} />}>
            <Route path="/host/dashboard" element={<HostDashboardPage />} />
            <Route path="/host/checkin/:eventId" element={<QRScannerPage />} />
            <Route path="/staff/checkin/:eventId" element={<QRScannerPage />} />
          </Route>

          {/* Admin routes */}
          <Route element={<ProtectedRoute roles={["admin"]} />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </AppLayout>
    </ErrorBoundary>
  );
}
