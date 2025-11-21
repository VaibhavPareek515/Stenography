import { BrowserRouter, Routes, Route, NavLink, Navigate } from "react-router-dom";
import "./App.css";
import { CanvasDecoder, CanvasEncoder } from "./components/CanvasPNGGenerator";

function App() {
  const navLinkClass = ({ isActive }) => (isActive ? "active" : undefined);

  return (
    <BrowserRouter>
      <div className="app-shell">
        <nav className="nav">
          <h1>Steganography</h1>
          <div className="nav-links">
            <NavLink to="/encode" className={navLinkClass}>
              Encode
            </NavLink>
            <NavLink to="/decode" className={navLinkClass}>
              Decode
            </NavLink>
          </div>
        </nav>

        <main>
          <Routes>
            <Route path="/" element={<Navigate to="/encode" replace />} />
            <Route path="/encode" element={<CanvasEncoder />} />
            <Route path="/decode" element={<CanvasDecoder />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
