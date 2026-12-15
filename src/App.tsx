import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ProtectedRoute } from './components/ProtectedRoute'
import { RequireRole } from './components/RequireRole'
import { ToastProvider } from './components/ui/ToastProvider'
import { AuthModalProvider } from './context/AuthModalProvider'
import { AuthProvider } from './context/AuthProvider'
import { SavedDestinationsProvider } from './context/SavedDestinationsProvider'
import { LanguageProvider } from './lib/i18n'
import { AdminLayout } from './layouts/AdminLayout'
import { GuideLayout } from './layouts/GuideLayout'
import { SiteLayout } from './layouts/SiteLayout'
import { Home } from './pages/Home'

const Explore = lazy(() => import('./pages/Explore').then((m) => ({ default: m.Explore })))
const Guides = lazy(() => import('./pages/Guides').then((m) => ({ default: m.Guides })))
const GuideDetails = lazy(() =>
  import('./pages/GuideDetails').then((m) => ({ default: m.GuideDetails })),
)
const GuideBookingRequestPage = lazy(() =>
  import('./pages/GuideBookingRequestPage').then((m) => ({
    default: m.GuideBookingRequestPage,
  })),
)
const BookingsPage = lazy(() =>
  import('./pages/BookingsPage').then((m) => ({ default: m.BookingsPage })),
)
const Destinations = lazy(() =>
  import('./pages/Destinations').then((m) => ({ default: m.Destinations })),
)
const DestinationDetails = lazy(() =>
  import('./pages/DestinationDetails').then((m) => ({ default: m.DestinationDetails })),
)
const PlanTrip = lazy(() => import('./pages/PlanTrip').then((m) => ({ default: m.PlanTrip })))
const BudgetPlannerPage = lazy(() =>
  import('./pages/BudgetPlannerPage').then((m) => ({ default: m.BudgetPlannerPage })),
)
const SearchResults = lazy(() =>
  import('./pages/SearchResults').then((m) => ({ default: m.SearchResults })),
)
const TripDetails = lazy(() =>
  import('./pages/TripDetails').then((m) => ({ default: m.TripDetails })),
)
const ItineraryPlanner = lazy(() =>
  import('./pages/ItineraryPlanner').then((m) => ({ default: m.ItineraryPlanner })),
)
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })))
const SavedTrips = lazy(() =>
  import('./pages/SavedTrips').then((m) => ({ default: m.SavedTrips })),
)
const Profile = lazy(() => import('./pages/Profile').then((m) => ({ default: m.Profile })))
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })))
const ForgotPassword = lazy(() =>
  import('./pages/ForgotPassword').then((m) => ({ default: m.ForgotPassword })),
)
const ResetPassword = lazy(() =>
  import('./pages/ResetPassword').then((m) => ({ default: m.ResetPassword })),
)
const Register = lazy(() => import('./pages/Register').then((m) => ({ default: m.Register })))
const About = lazy(() => import('./pages/About').then((m) => ({ default: m.About })))
const Contact = lazy(() => import('./pages/Contact').then((m) => ({ default: m.Contact })))
const FaqPage = lazy(() => import('./pages/FaqPage').then((m) => ({ default: m.FaqPage })))
const NotFound = lazy(() => import('./pages/NotFound').then((m) => ({ default: m.NotFound })))
const GuideApply = lazy(() =>
  import('./pages/GuideApply').then((m) => ({ default: m.GuideApply })),
)
const GuideLogin = lazy(() =>
  import('./pages/portal/GuideLogin').then((m) => ({ default: m.GuideLogin })),
)
const AdminLogin = lazy(() =>
  import('./pages/portal/AdminLogin').then((m) => ({ default: m.AdminLogin })),
)
const GuideDashboard = lazy(() =>
  import('./pages/portal/GuideDashboard').then((m) => ({ default: m.GuideDashboard })),
)
const GuideProfilePage = lazy(() =>
  import('./pages/portal/GuideProfilePage').then((m) => ({ default: m.GuideProfilePage })),
)
const GuideServicesPage = lazy(() =>
  import('./pages/portal/GuideServicesPage').then((m) => ({ default: m.GuideServicesPage })),
)
const GuideAvailabilityPage = lazy(() =>
  import('./pages/portal/GuideAvailabilityPage').then((m) => ({
    default: m.GuideAvailabilityPage,
  })),
)
const GuideBookingsPage = lazy(() =>
  import('./pages/portal/GuideBookingsPage').then((m) => ({
    default: m.GuideBookingsPage,
  })),
)
const GuideVerificationPage = lazy(() =>
  import('./pages/portal/GuideVerificationPage').then((m) => ({
    default: m.GuideVerificationPage,
  })),
)
const AdminDashboard = lazy(() =>
  import('./pages/portal/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
)
const AdminGuideQueue = lazy(() =>
  import('./pages/portal/AdminGuideQueue').then((m) => ({ default: m.AdminGuideQueue })),
)
const AdminGuideReviewPage = lazy(() =>
  import('./pages/portal/AdminGuideReviewPage').then((m) => ({
    default: m.AdminGuideReviewPage,
  })),
)
const PortalPlaceholderPage = lazy(() =>
  import('./pages/portal/PortalPlaceholderPage').then((m) => ({
    default: m.PortalPlaceholderPage,
  })),
)

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <LanguageProvider>
              <SavedDestinationsProvider>
                <AuthModalProvider>
                <Routes>
                  <Route element={<SiteLayout />}>
                    <Route index element={<Home />} />
                    <Route path="explore" element={<Explore />} />
                    <Route path="guides" element={<Guides />} />
                    <Route path="guides/:guideId" element={<GuideDetails />} />
                    <Route
                      path="guides/:guideId/book"
                      element={
                        <ProtectedRoute>
                          <GuideBookingRequestPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="destinations" element={<Destinations />} />
                    <Route path="destinations/:slug" element={<DestinationDetails />} />
                    <Route path="plan-trip" element={<PlanTrip />} />
                    <Route path="budget-planner" element={<BudgetPlannerPage />} />
                    <Route path="search-results" element={<SearchResults />} />
                    <Route path="trip/:id" element={<TripDetails />} />
                    <Route path="itinerary/:id" element={<ItineraryPlanner />} />
                    <Route
                      path="dashboard"
                      element={
                        <ProtectedRoute>
                          <Dashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="bookings"
                      element={
                        <ProtectedRoute>
                          <BookingsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="saved-trips"
                      element={
                        <ProtectedRoute>
                          <SavedTrips />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="profile"
                      element={
                        <ProtectedRoute>
                          <Profile />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="login" element={<Login />} />
                    <Route path="forgot-password" element={<ForgotPassword />} />
                    <Route path="reset-password" element={<ResetPassword />} />
                    <Route path="register" element={<Register />} />
                    <Route path="about" element={<About />} />
                    <Route
                      path="guide/apply"
                      element={
                        <ProtectedRoute>
                          <GuideApply />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="contact" element={<Contact />} />
                    <Route path="faq" element={<FaqPage />} />
                    <Route path="*" element={<NotFound />} />
                  </Route>

                  <Route path="guide/login" element={<GuideLogin />} />
                  <Route
                    path="guide"
                    element={
                      <RequireRole role="guide" loginPath="/guide/login">
                        <GuideLayout />
                      </RequireRole>
                    }
                  >
                    <Route index element={<GuideDashboard />} />
                    <Route path="verification" element={<GuideVerificationPage />} />
                    <Route path="services" element={<GuideServicesPage />} />
                    <Route path="availability" element={<GuideAvailabilityPage />} />
                    <Route path="bookings" element={<GuideBookingsPage />} />
                    <Route path="profile" element={<GuideProfilePage />} />
                    <Route
                      path="*"
                      element={
                        <PortalPlaceholderPage
                          title="Page not found"
                          description="This guide portal section does not exist."
                          phase="Not available"
                          bullets={['Use the sidebar to return to a valid section']}
                        />
                      }
                    />
                  </Route>

                  <Route path="admin/login" element={<AdminLogin />} />
                  <Route
                    path="admin"
                    element={
                      <RequireRole role="admin" loginPath="/admin/login">
                        <AdminLayout />
                      </RequireRole>
                    }
                  >
                    <Route index element={<AdminDashboard />} />
                    <Route path="guides" element={<AdminGuideQueue />} />
                    <Route path="guides/:guideId" element={<AdminGuideReviewPage />} />
                    <Route
                      path="users"
                      element={
                        <PortalPlaceholderPage
                          title="Traveller accounts"
                          description="Search travellers, review account status, and handle abuse or suspicious activity."
                          phase="Phase G"
                          bullets={[
                            'Search by name or email',
                            'Suspend and restore accounts',
                            'Role-aware actions',
                          ]}
                        />
                      }
                    />
                    <Route
                      path="bookings"
                      element={
                        <PortalPlaceholderPage
                          title="Guide bookings"
                          description="Inspect booking requests and statuses across the marketplace, including disputed trips."
                          phase="Phase G"
                          bullets={[
                            'Filter by status and date',
                            'View traveller and guide details',
                            'Resolve disputes with notes',
                          ]}
                        />
                      }
                    />
                    <Route
                      path="content"
                      element={
                        <PortalPlaceholderPage
                          title="Content management"
                          description="Manage destinations, guide packages, and review visibility without editing code."
                          phase="Phase H"
                          bullets={[
                            'Destination records and images',
                            'Guide package promotion',
                            'Review hiding and removal',
                          ]}
                        />
                      }
                    />
                    <Route
                      path="reports"
                      element={
                        <PortalPlaceholderPage
                          title="Reports and moderation"
                          description="Handle traveller and guide reports on listings, reviews, bookings, and accounts."
                          phase="Phase H"
                          bullets={[
                            'Open, reviewing, resolved, dismissed',
                            'Resolution notes and audit trail',
                            'Content moderation tools',
                          ]}
                        />
                      }
                    />
                    <Route
                      path="*"
                      element={
                        <PortalPlaceholderPage
                          title="Page not found"
                          description="This admin portal section does not exist."
                          phase="Not available"
                          bullets={['Use the sidebar to return to a valid section']}
                        />
                      }
                    />
                  </Route>
                </Routes>
                </AuthModalProvider>
              </SavedDestinationsProvider>
            </LanguageProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}

export default App
