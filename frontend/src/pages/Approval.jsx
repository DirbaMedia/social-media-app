/**
 * Genehmigungsseite
 * Übersicht und Verwaltung ausstehender Posts
 */

import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Pencil, Check, X, RefreshCw, FileCheck } from 'lucide-react';
import {
  getPendingPosts, approvePost, rejectPost,
  updateCaption, approveAllPosts,
} from '../services/api';

function Approval() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingPost, setEditingPost] = useState(null);
  const [editCaption, setEditCaption] = useState('');

  useEffect(() => {
    loadPosts();
  }, []);

  async function loadPosts() {
    setLoading(true);
    try {
      const data = await getPendingPosts();
      setGroups(data);
    } catch (error) {
      console.error('Fehler beim Laden:', error);
    } finally {
      setLoading(false);
    }
  }

  // Einzelnen Post genehmigen
  async function handleApprove(postId) {
    try {
      await approvePost(postId);
      removePost(postId);
    } catch (error) {
      alert('Fehler: ' + (error.response?.data?.error || error.message));
    }
  }

  // Einzelnen Post ablehnen
  async function handleReject(postId) {
    try {
      await rejectPost(postId);
      removePost(postId);
    } catch (error) {
      alert('Fehler: ' + (error.response?.data?.error || error.message));
    }
  }

  // Alle Posts eines Kunden genehmigen
  async function handleApproveAll(customerId) {
    if (!confirm('Alle ausstehenden Posts dieses Kunden genehmigen?')) return;
    try {
      await approveAllPosts(customerId);
      setGroups(prev => prev.filter(g => g.customerId !== customerId));
    } catch (error) {
      alert('Fehler: ' + (error.response?.data?.error || error.message));
    }
  }

  // Caption speichern
  async function handleSaveCaption(postId) {
    try {
      await updateCaption(postId, editCaption);
      // Caption in der lokalen Ansicht aktualisieren
      setGroups(prev => prev.map(group => ({
        ...group,
        posts: group.posts.map(post =>
          post.id === postId ? { ...post, caption: editCaption } : post
        ),
      })));
      setEditingPost(null);
    } catch (error) {
      alert('Fehler: ' + (error.response?.data?.error || error.message));
    }
  }

  // Post aus der lokalen Ansicht entfernen
  function removePost(postId) {
    setGroups(prev => prev
      .map(group => ({
        ...group,
        posts: group.posts.filter(p => p.id !== postId),
      }))
      .filter(group => group.posts.length > 0)
    );
  }

  // Datum formatieren
  function formatDate(dateStr) {
    if (!dateStr) return '–';
    return new Date(dateStr).toLocaleDateString('de-DE', {
      weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric',
    });
  }

  if (loading) {
    return <div className="loading-center"><div className="spinner" /></div>;
  }

  return (
    <div>
      <div className="card-header">
        <h2>Posts genehmigen</h2>
        <button className="btn btn-outline" onClick={loadPosts}>
          <RefreshCw size={16} /> Aktualisieren
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <FileCheck size={48} />
            <h3>Keine ausstehenden Posts</h3>
            <p>Alle Posts wurden bearbeitet. Sobald neue Posts generiert werden, erscheinen sie hier.</p>
          </div>
        </div>
      ) : (
        groups.map(group => (
          <div key={group.customerId} className="approval-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ borderBottom: 'none', marginBottom: 0, paddingBottom: 0 }}>
                {group.customerName}
                {group.instagramHandle && (
                  <span style={{ fontWeight: 400, color: 'var(--color-text-secondary)', marginLeft: '8px' }}>
                    @{group.instagramHandle}
                  </span>
                )}
                <span className="badge badge-pending" style={{ marginLeft: '12px' }}>
                  {group.posts.length} ausstehend
                </span>
              </h3>
              <button
                className="btn btn-success btn-sm"
                onClick={() => handleApproveAll(group.customerId)}
              >
                <CheckCircle size={14} /> Alle genehmigen
              </button>
            </div>

            {group.posts.map(post => (
              <div key={post.id} className="post-card">
                {/* Vorschaubild */}
                <img
                  src={`/api/placeholder/200/200`}
                  alt="Vorschau"
                  style={{ background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  onError={e => { e.target.style.display = 'none'; }}
                />

                {/* Post-Details */}
                <div className="post-info">
                  {editingPost === post.id ? (
                    /* Caption-Bearbeitung */
                    <div>
                      <textarea
                        value={editCaption}
                        onChange={e => setEditCaption(e.target.value)}
                        rows={4}
                        style={{
                          width: '100%', padding: '8px 12px',
                          border: '1px solid var(--color-primary)',
                          borderRadius: 'var(--radius)', fontFamily: 'inherit', fontSize: '14px',
                        }}
                      />
                      <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                        <button className="btn btn-primary btn-sm" onClick={() => handleSaveCaption(post.id)}>
                          <Check size={14} /> Speichern
                        </button>
                        <button className="btn btn-outline btn-sm" onClick={() => setEditingPost(null)}>
                          <X size={14} /> Abbrechen
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="post-caption">{post.caption}</p>
                      <div className="post-meta">
                        <span>Geplant: {formatDate(post.scheduled_date)}</span>
                        <span style={{ margin: '0 8px' }}>|</span>
                        <span>Plattform: {post.platform === 'both' ? 'Instagram & Facebook' : post.platform}</span>
                        <span style={{ margin: '0 8px' }}>|</span>
                        <span>Typ: {post.type === 'feed' ? 'Feed' : post.type === 'carousel' ? 'Karussell' : 'Story'}</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Aktionsbuttons */}
                {editingPost !== post.id && (
                  <div className="post-actions">
                    <button className="btn btn-success btn-sm" onClick={() => handleApprove(post.id)}>
                      <CheckCircle size={14} /> Genehmigen
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleReject(post.id)}>
                      <XCircle size={14} /> Ablehnen
                    </button>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => { setEditingPost(post.id); setEditCaption(post.caption); }}
                    >
                      <Pencil size={14} /> Bearbeiten
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ))
      )}
    </div>
  );
}

export default Approval;
