/* The frame around every page and the addresses. The old addresses of the blog, the questions and the search lead on. */
import { useEffect, useRef } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Weather from "./pages/Weather";
import MyCities from "./pages/MyCities";
import About from "./pages/About";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import { DEMO } from "./api";

export default function App() {
  const { pathname, hash } = useLocation();
  const content = useRef(null);
  const before = useRef(pathname);

  useEffect(() => {
    if (before.current !== pathname && !pathname.startsWith("/city/")) content.current.focus({ preventScroll: true });
    before.current = pathname;
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <Navbar />
      <main id="content" ref={content} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Weather />} />
          <Route path="/city/:id" element={<Weather />} />
          <Route path="/my-cities" element={<MyCities />} />
          <Route path="/about" element={<About />} />
          <Route path="/login" element={DEMO ? <Navigate to="/my-cities" replace /> : <Login />} />
          <Route path="/register" element={DEMO ? <Navigate to="/my-cities" replace /> : <Register />} />
          <Route path="/settings" element={DEMO ? <Navigate to="/my-cities" replace /> : <Settings />} />
          <Route path="/weather" element={<Navigate to="/" replace />} />
          <Route path="/faq" element={<Navigate to="/about" replace />} />
          <Route path="/blog/*" element={<Navigate to="/about" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
