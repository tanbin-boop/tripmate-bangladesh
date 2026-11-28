import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ProtectedRoute } from './components/ProtectedRoute'
import { ToastProvider } from './components/ui/ToastProvider'
import { AuthModalProvider } from './context/AuthModalProvider'
import { AuthProvider } from './context/AuthProvider'
import { SavedDestinationsProvider } from './context/SavedDestinationsProvider'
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
