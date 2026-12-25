import React from 'react'
import { EventBannerIllustration, ArrowLeftIcon } from '../../components/Icons'

export default function DetailAcaraPage({
  event,
  isSaved,
  isRegistered,
  onToggleSave,
  onBack,
  onStartRegister,
  onGoRiwayat,
}) {
  if (!event) return null
  const remaining = Math.max(0, event.quotaTotal - event.quotaFilled)
  const isFull = remaining === 0

  return (
    <div className="container section-py">
      <button type="button" className="btn btn-ghost" style={{ paddingLeft: 0, marginBottom: 'var(--space-md)' }} onClick={onBack}>
        <ArrowLeftIcon size={16} />
        <span>Kembali ke Katalog Acara</span>
      </button>

      <div className="detail-grid">
        <div className="card" style={{ padding: 'var(--space-lg)' }}>
          <div className="detail-banner">
            {event.posterUrl ? (
            <img
              src={event.posterUrl}
              alt={`Poster ${event.title}`}
              style={{
                width: '100%',
                height: '100%',
                maxHeight: 380,
                objectFit: 'cover',
                display: 'block',
                borderRadius: 'inherit',
              }}
            />
          ) : (
            <EventBannerIllustration type={event.bannerType} large />
          )}
          </div>

          <div className="event-badges" style={{ marginBottom: 14 }}>
            <span className="badge badge-green">
              Terverifikasi: {event.skpiPoints} Poin SKPI ({event.skpiField})
            </span>
            <span className="badge badge-gray">{event.mode}</span>
          </div>

          <h1 style={{ margin: '0 0 var(--space-sm)', fontSize: 26, fontWeight: 800, lineHeight: 1.25 }}>
            {event.title}
          </h1>
          <p style={{ margin: '0 0 var(--space-lg)', fontSize: 14, color: 'var(--color-text-secondary)' }}>
            Penyelenggara Resmi: <strong>{event.organizer}</strong>
          </p>

          <h2 style={{ margin: '0 0 10px', fontSize: 17, fontWeight: 700 }}>Tentang Kegiatan</h2>
          <p style={{ margin: '0 0 var(--space-lg)', fontSize: 14.5, color: 'var(--color-text-secondary)', lineHeight: 1.7 }}>
            {event.description}
          </p>

          <h2 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 700 }}>Ketentuan Pendaftaran Peserta</h2>
          <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--color-text-secondary)', fontSize: 14.5, lineHeight: 1.8 }}>
            {event.terms.map((term, i) => (
              <li key={i}>{term}</li>
            ))}
          </ul>
        </div>

        <aside className="card" style={{ padding: 'var(--space-lg)', position: 'sticky', top: 94 }}>
          <h2 style={{ margin: '0 0 var(--space-md)', fontSize: 18, fontWeight: 800 }}>
            Pilih Jadwal &amp; Rincian Pasti
          </h2>

          <div
            style={{
              background: 'var(--color-primary-soft)',
              border: '1px solid var(--color-primary-border)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--space-md)',
              marginBottom: 18,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--color-primary)', marginBottom: 6 }}>
              SESI PELAKSANAAN ACARA
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 'var(--space-xs)' }}>
              Sesi Utama: {event.dateLabel}
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--color-text-secondary)' }}>
              {event.timeLabel} • {event.location}
            </div>
          </div>

          <div style={{ marginBottom: 22 }}>
            <div className="info-kv-row">
              <span style={{ color: 'var(--color-text-muted)' }}>Biaya Pendaftaran</span>
              <strong>{event.fee}</strong>
            </div>
            <div className="info-kv-row">
              <span style={{ color: 'var(--color-text-muted)' }}>Fasilitas Peserta</span>
              <strong>{event.facility}</strong>
            </div>
            <div className="info-kv-row">
              <span style={{ color: 'var(--color-text-muted)' }}>Batas Pendaftaran</span>
              <strong>{event.deadlineShort}</strong>
            </div>
            <div className="info-kv-row">
              <span style={{ color: 'var(--color-text-muted)' }}>Sisa Kuota Kursi</span>
              <strong style={{ color: 'var(--badge-amber-text)' }}>Sisa {remaining} Kursi</strong>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {isRegistered ? (
              <button type="button" className="btn btn-success btn-lg btn-block" onClick={onGoRiwayat}>
                Sudah Terdaftar — Lihat E-Tiket
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-lg btn-block"
                disabled={isFull}
                onClick={() => onStartRegister(event.id)}
              >
                {isFull ? 'Kuota Penuh' : 'Daftar Sekarang'}
              </button>
            )}

            <button
              type="button"
              className="btn btn-outline btn-lg btn-block"
              style={isSaved ? { background: 'var(--color-primary-soft)' } : undefined}
              onClick={() => onToggleSave(event.id)}
            >
              {isSaved ? 'Tersimpan' : '+ Simpan ke Favorit'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
