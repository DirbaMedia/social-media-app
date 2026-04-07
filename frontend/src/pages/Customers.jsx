/**
 * Kunden-Übersichtsseite
 * Liste aller Kunden mit Aktionen
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Zap, Users } from 'lucide-react';
import { getCustomers, deleteCustomer, generateContent } from '../services/api';

function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCustomers();
  }, []);

  async function loadCustomers() {
    setLoading(true);
    try {
      const data = await getCustomers();
      setCustomers(data);
    } catch (error) {
      console.error('Fehler beim Laden:', error);
    } finally {
      setLoading(false);
    }
  }

  // Kunden löschen
  async function handleDelete(id, name) {
    if (!confirm(`"${name}" wirklich löschen? Alle zugehörigen Posts werden ebenfalls gelöscht.`)) return;
    try {
      await deleteCustomer(id);
      setCustomers(prev => prev.filter(c => c.id !== id));
    } catch (error) {
      alert('Fehler: ' + (error.response?.data?.error || error.message));
    }
  }

  // Content für einen Kunden generieren
  async function handleGenerate(id, name) {
    if (!confirm(`Content für "${name}" generieren?`)) return;
    try {
      const result = await generateContent(id);
      alert(result.message);
    } catch (error) {
      alert('Fehler: ' + (error.response?.data?.error || error.message));
    }
  }

  // Posting-Zeitplan als Text darstellen
  function formatSchedule(schedule) {
    if (!schedule || schedule.length === 0) return '–';
    const names = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
    const activeDays = schedule.filter(s => s.active);
    if (activeDays.length === 0) return '–';
    return activeDays.map(s => `${names[s.day]} ${s.time}`).join(', ');
  }

  if (loading) {
    return <div className="loading-center"><div className="spinner" /></div>;
  }

  return (
    <div>
      <div className="card-header">
        <h2>Kunden</h2>
        <Link to="/kunden/neu" className="btn btn-primary">
          <Plus size={16} /> Neuer Kunde
        </Link>
      </div>

      <div className="card">
        {customers.length === 0 ? (
          <div className="empty-state">
            <Users size={48} />
            <h3>Noch keine Kunden vorhanden</h3>
            <p>Erstelle deinen ersten Kunden, um mit der Content-Planung zu starten.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Instagram</th>
                  <th>Posts/Monat</th>
                  <th>Posting-Zeitplan</th>
                  <th>Aktionen</th>
                </tr>
              </thead>
              <tbody>
                {customers.map(customer => (
                  <tr key={customer.id}>
                    <td style={{ fontWeight: 500 }}>{customer.name}</td>
                    <td style={{ color: 'var(--color-text-secondary)' }}>
                      {customer.instagram_handle ? `@${customer.instagram_handle}` : '–'}
                    </td>
                    <td>{customer.posts_per_month}</td>
                    <td style={{ fontSize: '13px' }}>{formatSchedule(customer.posting_schedule)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => handleGenerate(customer.id, customer.name)}
                          title="Content generieren"
                        >
                          <Zap size={14} />
                        </button>
                        <Link
                          to={`/kunden/${customer.id}/bearbeiten`}
                          className="btn btn-outline btn-sm"
                          title="Bearbeiten"
                        >
                          <Pencil size={14} />
                        </Link>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(customer.id, customer.name)}
                          title="Löschen"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Customers;
