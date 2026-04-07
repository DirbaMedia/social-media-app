/**
 * Kundenformular
 * Anlegen und Bearbeiten von Kunden
 */

import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, ArrowLeft } from 'lucide-react';
import { createCustomer, getCustomer, updateCustomer } from '../services/api';

const WEEKDAYS = [
  { value: 0, label: 'So' },
  { value: 1, label: 'Mo' },
  { value: 2, label: 'Di' },
  { value: 3, label: 'Mi' },
  { value: 4, label: 'Do' },
  { value: 5, label: 'Fr' },
  { value: 6, label: 'Sa' },
];

const INITIAL_FORM = {
  name: '',
  website_url: '',
  instagram_handle: '',
  facebook_page_id: '',
  meta_access_token: '',
  posts_per_month: 10,
  story_time: '10:00',
  story_weekdays: [1, 3, 5],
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
            story_time: data.story_time?.slice(0, 5) || '10:00',
            story_weekdays: data.story_weekdays || [1, 3, 5],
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

  // Wochentag umschalten
  function toggleWeekday(day) {
    setForm(prev => ({
      ...prev,
      story_weekdays: prev.story_weekdays.includes(day)
        ? prev.story_weekdays.filter(d => d !== day)
        : [...prev.story_weekdays, day].sort(),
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
        await createCustomer(data);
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
          <div className="form-row">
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
              />
            </div>
            <div className="form-group">
              <label htmlFor="story_time">Story-Uhrzeit</label>
              <input
                id="story_time"
                name="story_time"
                type="time"
                value={form.story_time}
                onChange={handleChange}
              />
            </div>
          </div>

          {/* Wochentag-Auswahl */}
          <div className="form-group">
            <label>Story-Wochentage</label>
            <div className="weekday-picker">
              {WEEKDAYS.map(day => (
                <label key={day.value}>
                  <input
                    type="checkbox"
                    checked={form.story_weekdays.includes(day.value)}
                    onChange={() => toggleWeekday(day.value)}
                  />
                  {day.label}
                </label>
              ))}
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
