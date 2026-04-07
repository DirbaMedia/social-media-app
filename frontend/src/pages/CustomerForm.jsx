/**
 * Kundenformular
 * Anlegen und Bearbeiten von Kunden mit individuellem Posting-Zeitplan
 */

import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, ArrowLeft, Clock } from 'lucide-react';
import { createCustomer, getCustomer, updateCustomer } from '../services/api';

// Wochentage auf Deutsch
const WEEKDAYS = [
  { value: 0, label: 'Sonntag', short: 'So' },
  { value: 1, label: 'Montag', short: 'Mo' },
  { value: 2, label: 'Dienstag', short: 'Di' },
  { value: 3, label: 'Mittwoch', short: 'Mi' },
  { value: 4, label: 'Donnerstag', short: 'Do' },
  { value: 5, label: 'Freitag', short: 'Fr' },
  { value: 6, label: 'Samstag', short: 'Sa' },
];

// Standard-Zeitplan: Mo, Mi, Fr aktiv um 10:00
const DEFAULT_SCHEDULE = WEEKDAYS.map(d => ({
  day: d.value,
  active: [1, 3, 5].includes(d.value),
  time: '10:00',
}));

const INITIAL_FORM = {
  name: '',
  website_url: '',
  instagram_handle: '',
  facebook_page_id: '',
  meta_access_token: '',
  posts_per_month: 10,
  posting_schedule: DEFAULT_SCHEDULE,
};

function CustomerForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  // Bei Bearbeitung: Kundendaten laden
  useEffect(() => {
    if (isEdit) {
      setLoading(true);
      getCustomer(id)
        .then(data => {
          setForm({
            name: data.name || '',
            website_url: data.website_url || '',
            instagram_handle: data.instagram_handle || '',
            facebook_page_id: data.facebook_page_id || '',
            meta_access_token: data.meta_access_token || '',
            posts_per_month: data.posts_per_month || 10,
            posting_schedule: data.posting_schedule || DEFAULT_SCHEDULE,
          });
        })
        .catch(() => alert('Kunde nicht gefunden'))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  // Feldwert ändern
  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: null }));
  }

  // Tag ein-/ausschalten (Toggle)
  function toggleDay(dayIndex) {
    setForm(prev => ({
      ...prev,
      posting_schedule: prev.posting_schedule.map(entry =>
        entry.day === dayIndex ? { ...entry, active: !entry.active } : entry
      ),
    }));
  }

  // Uhrzeit für einen Tag ändern
  function setDayTime(dayIndex, time) {
    setForm(prev => ({
      ...prev,
      posting_schedule: prev.posting_schedule.map(entry =>
        entry.day === dayIndex ? { ...entry, time } : entry
      ),
    }));
  }

  // Validierung
  function validate() {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = 'Kundenname ist erforderlich';
    if (form.website_url && !/^https?:\/\/.+/.test(form.website_url)) {
      newErrors.website_url = 'Bitte eine gültige URL eingeben (mit http/https)';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  // Formular absenden
  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const data = {
        ...form,
        posts_per_month: parseInt(form.posts_per_month, 10),
      };

      if (isEdit) {
        await updateCustomer(id, data);
      } else {
        const result = await createCustomer(data);
        if (result.warning) {
          alert('Hinweis: ' + result.warning);
        }
      }
      navigate('/kunden');
    } catch (error) {
      const serverErrors = error.response?.data?.errors;
      if (serverErrors) {
        const mapped = {};
        serverErrors.forEach(e => { mapped[e.path] = e.msg; });
        setErrors(mapped);
      } else {
        alert('Fehler: ' + (error.response?.data?.error || error.message));
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="loading-center"><div className="spinner" /></div>;
  }

  return (
    <div>
      <div className="card-header">
        <h2>{isEdit ? 'Kunde bearbeiten' : 'Neuer Kunde'}</h2>
        <button className="btn btn-outline" onClick={() => navigate('/kunden')}>
          <ArrowLeft size={16} /> Zurück
        </button>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          {/* Grunddaten */}
          <div className="form-group">
            <label htmlFor="name">Kundenname *</label>
            <input
              id="name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="z.B. Muster GmbH"
            />
            {errors.name && <small style={{ color: 'var(--color-danger)' }}>{errors.name}</small>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="website_url">Webseiten-URL</label>
              <input
                id="website_url"
                name="website_url"
                value={form.website_url}
                onChange={handleChange}
                placeholder="https://www.beispiel.de"
              />
              {errors.website_url && <small style={{ color: 'var(--color-danger)' }}>{errors.website_url}</small>}
            </div>
            <div className="form-group">
              <label htmlFor="instagram_handle">Instagram-Handle</label>
              <input
                id="instagram_handle"
                name="instagram_handle"
                value={form.instagram_handle}
                onChange={handleChange}
                placeholder="meinprofil (ohne @)"
              />
            </div>
          </div>

          {/* Meta-Daten */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="facebook_page_id">Facebook-Page-ID</label>
              <input
                id="facebook_page_id"
                name="facebook_page_id"
                value={form.facebook_page_id}
                onChange={handleChange}
                placeholder="123456789"
              />
            </div>
            <div className="form-group">
              <label htmlFor="meta_access_token">Meta-Access-Token</label>
              <input
                id="meta_access_token"
                name="meta_access_token"
                type="password"
                value={form.meta_access_token}
                onChange={handleChange}
                placeholder="Token eingeben..."
              />
            </div>
          </div>

          {/* Posting-Einstellungen */}
          <div className="form-group">
            <label htmlFor="posts_per_month">Posts pro Monat</label>
            <input
              id="posts_per_month"
              name="posts_per_month"
              type="number"
              min="1"
              max="100"
              value={form.posts_per_month}
              onChange={handleChange}
              style={{ maxWidth: '200px' }}
            />
          </div>

          {/* Posting-Zeitplan pro Tag */}
          <div className="form-group">
            <label><Clock size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />Story-Zeitplan</label>
            <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '12px' }}>
              Klicke auf einen Tag um ihn zu aktivieren/deaktivieren. Stelle die Uhrzeit individuell pro Tag ein.
              <br />Beiträge werden automatisch gleichmäßig über den Monat verteilt.
            </p>
            <div className="schedule-grid">
              {WEEKDAYS.map(weekday => {
                const entry = form.posting_schedule.find(s => s.day === weekday.value) || { active: false, time: '10:00' };
                return (
                  <div
                    key={weekday.value}
                    className={`schedule-row ${entry.active ? 'schedule-row--active' : ''}`}
                  >
                    {/* Tag-Toggle */}
                    <button
                      type="button"
                      className={`schedule-day-toggle ${entry.active ? 'schedule-day-toggle--active' : ''}`}
                      onClick={() => toggleDay(weekday.value)}
                    >
                      <span className="schedule-day-short">{weekday.short}</span>
                      <span className="schedule-day-full">{weekday.label}</span>
                    </button>

                    {/* Uhrzeit-Picker (nur wenn aktiv) */}
                    {entry.active ? (
                      <div className="schedule-time">
                        <input
                          type="time"
                          value={entry.time}
                          onChange={e => setDayTime(weekday.value, e.target.value)}
                          className="schedule-time-input"
                        />
                      </div>
                    ) : (
                      <div className="schedule-time schedule-time--disabled">
                        <span>—</span>
                      </div>
                    )}

                    {/* Status-Indikator */}
                    <div className={`schedule-status ${entry.active ? 'schedule-status--active' : ''}`}>
                      {entry.active ? 'Aktiv' : 'Aus'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Absenden */}
          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              {saving ? 'Wird gespeichert...' : (isEdit ? 'Speichern' : 'Kunde anlegen')}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => navigate('/kunden')}>
              Abbrechen
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CustomerForm;
