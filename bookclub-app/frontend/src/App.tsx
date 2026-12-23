import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useParams } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { BrandProvider } from './contexts/BrandContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { UploadModalProvider, useUploadModal, GENERIC_UPLOAD_CONFIG } from './contexts/UploadModalContext';
import { FEATURED_ACTIVITIES_PATH } from './config/neighbourhoods';
import CreateListingModal from './components/CreateListingModal';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';

import ProtectedRoute from './components/ProtectedRoute';
import ClubProtectedRoute from './components/ClubProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import AuthCallback from './pages/AuthCallback';
import ProfileEdit from './pages/ProfileEdit';
import About from './pages/About';
import BlogsIndex from './pages/blogs/BlogsIndex';
import BlogPost from './pages/blogs/BlogPost';
import BookDetails from './pages/BookDetails';
import AddBook from './pages/AddBook';
import EditBook from './pages/EditBook';
import Clubs from './pages/Clubs';
import BrowseClubs from './pages/BrowseClubs';
import Messages from './pages/Messages';
import UserProfile from './pages/UserProfile';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import ContactPage from './pages/ContactPage';
import NotificationSettings from './pages/NotificationSettings';
import LibraryHub from './pages/LibraryHub';
import LibraryPage from './pages/LibraryPage';
import MyLibraryHub from './pages/MyLibraryHub';
import MyItemsPage from './pages/MyItemsPage';
import ClubRequests from './pages/ClubRequests';
import ClubMembers from './pages/ClubMembers';
import ClubBooks from './pages/ClubBooks';
import ClubJoinQr from './pages/ClubJoinQr';
import ClubEvents from './pages/ClubEvents';
import LostFoundHub from './pages/LostFoundHub';
import LostFoundDetails from './pages/LostFoundDetails';
import MyLostFound from './pages/MyLostFound';
import { LIBRARY_CONFIGS } from './config/libraryConfig';

function LegacyClubParamRedirect({ to }: { to: (param: string) => string }) {
  const { clubId, slug } = useParams<{ clubId?: string; slug?: string }>();
  const param = clubId || slug;
  if (!param) return <Navigate to="/neighbourhoods" replace />;
  return <Navigate to={to(param)} replace />;
}

function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full text-center bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
        <p className="text-5xl mb-3">🗺️</p>
        <h1 className="text-2xl font-black text-gray-900">Page not found</h1>
        <p className="text-sm text-gray-500 mt-2">
          We couldn't find that page. It may have moved or the link may be out of date.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-colors"
          >
            Go Home
          </Link>
          <Link
            to={FEATURED_ACTIVITIES_PATH}
            className="px-5 py-2.5 bg-white text-gray-700 border border-gray-300 rounded-xl font-semibold text-sm hover:bg-gray-50 transition-colors"
          >
            Explore Activities
          </Link>
        </div>
      </div>
    </div>
  );
}

function GlobalUploadModal() {
  const { isOpen, closeModal, notifyCreated } = useUploadModal();
  if (!isOpen) return null;
  return (
    <CreateListingModal
      config={GENERIC_UPLOAD_CONFIG}
      onClose={closeModal}
      onCreated={() => {
        notifyCreated();
        closeModal();
      }}
    />
  );
}

function App() {

  return (
    <Router>
      <ScrollToTop />
      <NotificationProvider>
        <BrandProvider>
          <AuthProvider>
          <UploadModalProvider>
          <div className="App">
            <GlobalUploadModal />
            <Navbar />
            <main className="min-h-screen bg-gray-50 pb-20 md:pb-0">
              <Routes>
                <Route path="/auth/callback" element={<AuthCallback />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Navigate to="/login" replace />} />
                <Route path="/about" element={<About />} />
                <Route path="/about/blogs" element={<BlogsIndex />} />
                <Route path="/about/blogs/:slug" element={<BlogPost />} />
                <Route path="/library" element={<LibraryHub />} />
                {LIBRARY_CONFIGS.filter(c => c.slug !== 'lost-found').map((cfg) => (
                  <Route
                    key={cfg.slug}
                    path={`/library/${cfg.slug}`}
                    element={<LibraryPage config={cfg} />}
                  />
                ))}
                
                {/* Unified Management Routes */}
                <Route
                  path="/my-library"
                  element={
                    <ProtectedRoute>
                      <MyLibraryHub />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-library/lost-found"
                  element={<Navigate to="/my-lost-and-found" replace />}
                />
                <Route
                  path="/my-library/:categorySlug"
                  element={
                    <ProtectedRoute>
                      <MyItemsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/library/lost-found"
                  element={<LostFoundHub />}
                />
                <Route
                  path="/library/lost-found/:id"
                  element={<LostFoundDetails />}
                />
                <Route
                  path="/my-lost-and-found"
                  element={
                    <ProtectedRoute>
                      <MyLostFound />
                    </ProtectedRoute>
                  }
                />

                {/* Legacy & Backward Compatibility Redirects */}
                <Route path="/libraries" element={<Navigate to="/library" replace />} />
                <Route path="/libraries/*" element={<Navigate to="/library" replace />} />

                <Route
                  path="/books/:bookId"
                  element={<BookDetails />}
                />
                <Route
                  path="/books/new"
                  element={
                    <ProtectedRoute>
                      <AddBook />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/books/:bookId/edit"
                  element={
                    <ProtectedRoute>
                      <EditBook />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/messages"
                  element={
                    <ProtectedRoute>
                      <Messages />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/messages/:conversationId"
                  element={
                    <ProtectedRoute>
                      <Messages />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/users/:userId"
                  element={
                    <ProtectedRoute>
                      <UserProfile />
                    </ProtectedRoute>
                  }
                />
                {/* Primary Activities & Neighbourhoods Routes */}
                <Route
                  path="/"
                  element={<Home />}
                />
                <Route
                  path="/activities"
                  element={
                    <ClubProtectedRoute>
                      <ClubEvents />
                    </ClubProtectedRoute>
                  }
                />
                <Route
                  path="/neighbourhoods"
                  element={
                    <ClubProtectedRoute>
                      <Clubs />
                    </ClubProtectedRoute>
                  }
                />
                <Route
                  path="/neighbourhoods/browse"
                  element={
                    <ProtectedRoute>
                      <BrowseClubs />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/neighbourhoods/:clubId/requests"
                  element={
                    <ClubProtectedRoute>
                      <ClubRequests />
                    </ClubProtectedRoute>
                  }
                />
                <Route
                  path="/neighbourhoods/:clubId/members"
                  element={
                    <ClubProtectedRoute>
                      <ClubMembers />
                    </ClubProtectedRoute>
                  }
                />
                <Route
                  path="/neighbourhoods/:slug/explore"
                  element={
                    <ClubProtectedRoute>
                      <ClubBooks />
                    </ClubProtectedRoute>
                  }
                />
                {/* Public: anyone (even logged out) can browse a public neighbourhood's activities */}
                <Route path="/neighbourhoods/:slug/activities" element={<ClubEvents />} />
                <Route path="/neighbourhoods/:slug/activities/:eventId" element={<ClubEvents />} />

                {/* Backward Compatibility Redirects for Clubs & Events */}
                <Route path="/events" element={<Navigate to="/activities" replace />} />
                <Route path="/clubs" element={<Navigate to="/neighbourhoods" replace />} />
                <Route path="/clubs/browse" element={<Navigate to="/neighbourhoods/browse" replace />} />
                <Route path="/clubs/:clubId/requests" element={<LegacyClubParamRedirect to={(id) => `/neighbourhoods/${id}/requests`} />} />
                <Route path="/clubs/:clubId/members" element={<LegacyClubParamRedirect to={(id) => `/neighbourhoods/${id}/members`} />} />
                <Route path="/clubs/:slug/explore" element={<LegacyClubParamRedirect to={(s) => `/neighbourhoods/${s}/explore`} />} />
                <Route path="/clubs/:slug/events" element={<LegacyClubParamRedirect to={(s) => `/neighbourhoods/${s}/activities`} />} />
                <Route
                  path="/clubs/:clubId/join-qr"
                  element={<ClubJoinQr />}
                />
                <Route
                  path="/neighbourhoods/:clubId/join-qr"
                  element={<ClubJoinQr />}
                />
                <Route
                  path="/my-books"
                  element={<Navigate to="/my-library/books" replace />}
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfileEdit />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings/notifications"
                  element={
                    <ProtectedRoute>
                      <NotificationSettings />
                    </ProtectedRoute>
                  }
                />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>
            <Footer />
          </div>
          </UploadModalProvider>
        </AuthProvider>
      </BrandProvider>
    </NotificationProvider>
    </Router>
  );
}

export default App;
