import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ProtectedRoute } from './components/ProtectedRoute'
import { RequireRole } from './components/RequireRole'
import { ToastProvider } from './components/ui/ToastProvider'
import { AuthModalProvider } from './context/AuthModalProvider'
import { AuthProvider } from './context/AuthProvider'
import { SavedDestinationsProvider } from './context/SavedDestinationsProvider'
import { AdminLayout } from './layouts/AdminLayout'
import { GuideLayout } from './layouts/GuideLayout'
import { SiteLayout } from './layouts/SiteLayout'
import { Home } from './pages/Home'

const Explore = lazy(() => import('./pages/Explore').then((m) => ({ default: m.Explore })))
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
const Register = lazy(() => import('./pages/Register').then((m) => ({ default: m.Register })))
const About = lazy(() => import('./pages/About').then((m) => ({ default: m.About })))
const Contact = lazy(() => import('./pages/Contact').then((m) => ({ default: m.Contact })))
const FaqPage = lazy(() => import('./pages/FaqPage').then((m) => ({ default: m.FaqPage })))
const NotFound = lazy(() => import('./pages/NotFound').then((m) => ({ default: m.NotFound })))
const GuideLogin = lazy(() =>
  import('./pages/portal/GuideLogin').then((m) => ({ default: m.GuideLogin })),
)
const AdminLogin = lazy(() =>
  import('./pages/portal/AdminLogin').then((m) => ({ default: m.AdminLogin })),
)
const GuideDashboard = lazy(() =>
  import('./pages/portal/GuideDashboard').then((m) => ({ default: m.GuideDashboard })),
)
const AdminDashboard = lazy(() =>
  import('./pages/portal/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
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
            <SavedDestinationsProvider>
              <AuthModalProvider>
                <Routes>
                  <Route element={<SiteLayout />}>
                    <Route index element={<Home />} />
                    <Route path="explore" element={<Explore />} />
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
                    <Route path="register" element={<Register />} />
                    <Route path="about" element={<About />} />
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
                    <Route
                      path="verification"
                      element={
                        <PortalPlaceholderPage
                          title="Identity verification"
                          description="Upload a government ID for manual review. Documents stay private and are only visible to you and authorised TripMate staff."
                          phase="Phase B"
                          bullets={[
                            'Upload National ID, passport, or driving licence',
                            'Documents stored in a private bucket',
                            'Manual review with an approval note',
                          ]}
                        />
                      }
                    />
                    <Route
                      path="services"
                      element={
                        <PortalPlaceholderPage
                          title="Your services"
                          description="Create the guided experiences travellers can book, with transparent BDT pricing and group limits."
                          phase="Phase D"
                          bullets={[
                            'Hourly, half-day, full-day, and per-person pricing',
                            'Included and excluded items',
                            'Minimum and maximum group size',
                          ]}
                        />
                      }
                    />
                    <Route
                      path="bookings"
                      element={
                        <PortalPlaceholderPage
                          title="Booking requests"
                          description="Respond to traveller requests, confirm dates, and mark completed trips."
                          phase="Phase E"
                          bullets={[
                            'Accept or reject requests',
                            'Overlapping dates are blocked',
                            'Notifications for every status change',
                          ]}
                        />
                      }
                    />
                    <Route
                      path="profile"
                      element={
                        <PortalPlaceholderPage
                          title="Guide profile"
                          description="Tell travellers who you are, where you guide, and what makes your trips different."
                          phase="Phase B"
                          bullets={[
                            'Bio, languages, and specialties',
                            'Service areas linked to destinations',
                            'Profile and cover photos',
                          ]}
                        />
                      }
                    />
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
                    <Route
                      path="guides"
                      element={
                        <PortalPlaceholderPage
                          title="Guide applications"
                          description="Review guide profiles and identity documents, then approve, reject, or request more information."
                          phase="Phase B"
                          bullets={[
                            'Pending and under-review queue',
                            'Approve, reject, or suspend with notes',
                            'Every decision written to the audit log',
                          ]}
                        />
                      }
                    />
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
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}

export default App
