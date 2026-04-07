/**
 * Dashboard-Seite
 * Übersicht aller Kunden mit Post-Status
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Zap, Users, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { getDashboard, getDashboardStats, generateAllContent } from '../services/api';

function Dashboard() {
  const [customers, setCustomers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  // Daten beim Laden der Seite abrufen
  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [dashData, statsData] = await Promise.all([
        getDashboard(),
        getDashboardStats(),
      ]);
      setCustomers(dashData);
      setStats(statsData);
    } catch (error) {
      console.error('Dashboard-Fehler:', error);
    } finally {
      setLoading(false);
    }
  }

  // Content-Generierung für alle Kunden auslösen
  async function handleGenerateAll() {
    if (!confirm('Content für alle Kunden generieren? Dies kann einige Minuten dauern.')) return;
    setGenerating(true);
    try {
      await generateAllContent();
      alert('Content-Generierung gestartet! Du erhältst eine E-Mail wenn alles fertig ist.');
    } catch (error) {
      alert('Fehler: ' + (error.response?.data?.error || error.message));
    } finally {
      setGenerating(false);
    }
  }

  // Datum formatieren
  function formatDate(dateStr) {
    if (!dateStr) return '–';
    return new Date(dateStr).toLocaleDateString('de-DE', {
      day: '2-digit', month: '2-digit', year: 'numeric',
    });
  }

  if (loading) {
    return <div className="loading-center"><div className="spinner" /></div>;
  }

  return (
    <div>
      <div className="card-header">
        <h2>Dashboard</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-outline" onClick={loadData}>
            <RefreshCw size={16} /> Aktualisieren
          </button>
          <button
            className="btn btn-primary"
            onClick={handleGenerateAll}
            disabled={generating}
          >
            <Zap size={16} />
            {generating ? 'Wird generiert...' : 'Alle generieren'}
          </button>
        </div>
      </div>

      {/* Statistik-Karten */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.total_customers}</div>
            <div className="stat-label"><Users size={14} style={{ verticalAlign: 'middle' }} /> Kunden gesamt</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{stats.total_pending}</div>
            <div className="stat-label"><Clock size={14} style={{ verticalAlign: 'middle' }} /> Ausstehend</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.total_approved}</div>
            <div className="stat-label"><CheckCircle size={14} style={{ verticalAlign: 'middle' }} /> Genehmigt</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--color-info)' }}>{stats.posted_this_month}</div>
            <div className="stat-label"><CheckCircle size={14} style={{ verticalAlign: 'middle' }} /> Gepostet (Monat)</div>
          </div>
          {parseInt(stats.total_errors) > 0 && (
            <div className="stat-card">
              <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.total_errors}</div>
              <div className="stat-label"><AlertCircle size={14} style={{ verticalAlign: 'middle' }} /> Fehler</div>
            </div>
          )}
        </div>
      )}

      {/* Kundentabelle */}
      <div className="card">
        {customers.length === 0 ? (
          <div className="empty-state">
            <Users size={48} />
            <h3>Noch keine Kunden</h3>
            <p>Lege deinen ersten Kunden an, um loszulegen.</p>
            <Link to="/kunden/neu" className="btn btn-primary" style={{ marginTop: '16px' }}>
              Kunden anlegen
            </Link>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Kunde</th>
                  <th>Instagram</th>
                  <th>Ausstehend</th>
                  <th>Genehmigt</th>
                  <th>Gepostet</th>
                  <th>Letzter Post</th>
                  <th>Nächster Post</th>
                </tr>
              </thead>
              <tbody>
                {customers.map(customer => (
                  <tr key={customer.id}>
                    <td>
                      <Link to={`/kunden/${customer.id}/bearbeiten`} style={{ color: 'var(--color-primary)', textDecoration: 'none', fontWeight: 500 }}>
                        {customer.name}
                      </Link>
                    </td>
                    <td style={{ color: 'var(--color-text-secondary)' }}>
                      {customer.instagram_handle ? `@${customer.instagram_handle}` : '–'}
                    </td>
                    <td>
                      {parseInt(customer.pending_count) > 0 ? (
                        <span className="badge badge-pending">{customer.pending_count}</span>
                      ) : '0'}
                    </td>
                    <td>
                      {parseInt(customer.approved_count) > 0 ? (
                        <span className="badge badge-approved">{customer.approved_count}</span>
                      ) : '0'}
                    </td>
                    <td>
                      {parseInt(customer.posted_count) > 0 ? (
                        <span className="badge badge-posted">{customer.posted_count}</span>
                      ) : '0'}
                    </td>
                    <td style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                      {formatDate(customer.last_posted_at)}
                    </td>
                    <td style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                      {formatDate(customer.next_scheduled_date)}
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

export default Dashboard;
