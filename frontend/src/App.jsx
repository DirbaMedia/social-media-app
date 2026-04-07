/**
 * Haupt-App-Komponente
 * Routing und Layout der Anwendung
 */

import { Routes, Route, NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, FileCheck, Settings } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import CustomerForm from './pages/CustomerForm';
import Approval from './pages/Approval';

function App() {
  return (
    <div className="app-layout">
      {/* Seitenleiste */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>Social Media</h1>
          <span>Agentur-Manager</span>
        </div>
        <ul className="sidebar-nav">
          <li>
            <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>
              <LayoutDashboard size={18} />
              Dashboard
            </NavLink>
          </li>
          <li>
            <NavLink to="/kunden" className={({ isActive }) => isActive ? 'active' : ''}>
              <Users size={18} />
              Kunden
            </NavLink>
          </li>
          <li>
            <NavLink to="/genehmigung" className={({ isActive }) => isActive ? 'active' : ''}>
              <FileCheck size={18} />
              Genehmigung
            </NavLink>
          </li>
        </ul>
      </aside>

      {/* Hauptinhalt */}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/kunden" element={<Customers />} />
          <Route path="/kunden/neu" element={<CustomerForm />} />
          <Route path="/kunden/:id/bearbeiten" element={<CustomerForm />} />
          <Route path="/genehmigung" element={<Approval />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
