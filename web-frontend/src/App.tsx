import Container from "@mui/material/Container";
import ErrorBoundary from "./components/error-boundary/error-boundary";
import { Outlet } from "react-router-dom";
import TiledAppBar from "./components/tiled-app-bar/tiled-app-bar";
import { useEffect, useState } from "react";
import { fetchSettings } from "./settings";
import { SettingsContext, emptySettings } from "./context/settings";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Suspense, lazy } from "react";
import Skeleton from "@mui/material/Skeleton";
import { AuthProvider } from "./auth/AuthProvider";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage } from "./components/LoginPage/loginPage";
import { AuthCallback } from "./components/AuthCallback";

const Browse = lazy(() => import("./routes/browse").catch(() => {
  console.error('Failed to load Browse component');
  // Return a fallback component
  return {
    default: () => (
      <div>
        <h1>Error Loading Browse</h1>
        <p>Please refresh the page or contact support.</p>
      </div>
    )
  };
}));

function MainContainer() {
  return (
    <Container>
      <TiledAppBar />
      <ErrorBoundary>
        <Outlet />
      </ErrorBoundary>
    </Container>
  );
}

// This is set in vite.config.js. It is the base path of the ui.
const basename = import.meta.env.BASE_URL;

function App() {
  const [settings, setSettings] = useState(emptySettings);
  useEffect(() => {
    const controller = new AbortController();
    async function initSettingsContext() {
      const data = await fetchSettings(controller.signal);
      setSettings(data);
    }
    initSettingsContext();
  }, []);
  return (
    <SettingsContext.Provider value={settings}>
      <BrowserRouter basename={basename}>
        <ErrorBoundary>
          {/* Wrap everything in AuthProvider */}
          <AuthProvider>
            <Suspense fallback={<Skeleton variant="rectangular" height={400} />}>
              <Routes>
                {/* Public routes - no authentication required */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/auth/code" element={<AuthCallback />} />

                {/* Protected routes - authentication required */}
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <MainContainer />
                    </ProtectedRoute>
                  }
                >
                  <Route path="browse/*" element={<Browse />} />
                </Route>

                {/* 404 route */}
                <Route
                  path="*"
                  element={
                    <main style={{ padding: "1rem" }}>
                      <p>There's nothing here!</p>
                    </main>
                  }
                />
              </Routes>
            </Suspense>
          </AuthProvider>
        </ErrorBoundary>
      </BrowserRouter>
    </SettingsContext.Provider>
  );
}

export default App;
