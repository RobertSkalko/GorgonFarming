import { useEffect } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { inventory, preparation } from "./lib/config";
import { EditSpotPage } from "./pages/EditSpotPage";
import { EditorIndexPage } from "./pages/EditorIndexPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PresetsPage } from "./pages/PresetsPage";
import { SpotDetailPage } from "./pages/SpotDetailPage";

export default function App() {
  return (
    <div className="app">
      <ScrollToTop />
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true">
              <defs>
                <linearGradient id="brand-gradient" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#e3a04a" />
                  <stop offset="1" stopColor="#b4552f" />
                </linearGradient>
              </defs>
              <path
                d="M32 6 57 17v17c0 13-10.4 21.4-25 25C17.4 55.4 7 47 7 34V17Z"
                fill="none"
                stroke="url(#brand-gradient)"
                strokeWidth="3"
              />
              <path
                d="M19 40c5.5-2.2 8.8-6.6 13-14 4.2 7.4 7.5 11.8 13 14-3.3 3.3-7.7 5.5-13 6.6-5.3-1.1-9.7-3.3-13-6.6Z"
                fill="url(#brand-gradient)"
              />
            </svg>
            <span className="brand-name">
              Gorgon <span>Farming</span>
            </span>
          </Link>

          <nav className="main-nav">
            <NavLink to="/" end>
              Spots
            </NavLink>
            <NavLink to="/preparation">Preparation</NavLink>
            <NavLink to="/inventory">Inventory</NavLink>
            <NavLink to="/editor">Editor</NavLink>
          </nav>
        </div>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/spots/:id" element={<SpotDetailPage />} />
          <Route
            path="/preparation"
            element={<PresetsPage collection={preparation} basePath="/preparation" />}
          />
          <Route
            path="/preparation/:presetId"
            element={<PresetsPage collection={preparation} basePath="/preparation" />}
          />
          <Route
            path="/inventory"
            element={<PresetsPage collection={inventory} basePath="/inventory" />}
          />
          <Route
            path="/inventory/:presetId"
            element={<PresetsPage collection={inventory} basePath="/inventory" />}
          />
          <Route path="/editor" element={<EditorIndexPage />} />
          <Route path="/editor/new" element={<EditSpotPage />} />
          <Route path="/editor/:id" element={<EditSpotPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <p>Unofficial fan project. Project: Gorgon and its assets belong to Elder Game.</p>
          <p>Monster and ability data includes portions copyright Elder Game, LLC.</p>
          <p>
            Spot data lives in <code>src/data/spots</code> as plain JSON.
          </p>
        </div>
      </footer>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
