import React from 'react'
import { EventBannerIllustration, BookmarkIcon, MapPinIcon } from './Icons'

export default function EventCard({
  event,
  isSaved,
  isRegistered = false,
  onToggleSave,
  onViewDetail,
  showDeadline = false,
}) {
  const remaining = Math.max(0, event.quotaTotal - event.quotaFilled)
  const urgencyText =
    event.id === 'evt-lkti-2026'
      ? event.urgencyBadge
      : event.id === 'evt-cyber-2026' || event.id === 'evt-karir-2026'
      ? 'Kuota Tersedia'
      : `Sisa ${remaining} Kursi`

  const urgencyClass =
    event.urgencyTone === 'red'
      ? 'badge-red'
      : event.urgencyTone === 'blue'
      ? 'badge-blue'
      : 'badge-amber'

  return (
    <article className={`event-card ${isRegistered ? 'event-card--registered' : ''}`}>
      <div className="event-banner" onClick={() => onViewDetail(event.id)}>
        {event.posterUrl ? (
  <img
    src={event.posterUrl}
    alt={`Poster ${event.shortTitle || event.title}`}
    loading="lazy"
    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        <EventBannerIllustration type={event.bannerType} />
      )}
        <div
          className={`event-banner-overlay-badges ${
            isRegistered ? 'has-registered-pill' : ''
          }`}
        >
          {event.isSkpi && <span className="badge badge-green">{event.skpiPoints} Poin SKPI</span>}
          {!isRegistered && <span className={`badge ${urgencyClass}`}>{urgencyText}</span>}
        </div>
        {isRegistered && (
          <span className="event-banner-registered-pill" aria-label="Sudah terdaftar">
            <span>Terdaftar</span>
          </span>
        )}
      </div>

      <div className="event-card-body">
        <div className="event-badges event-badges-desktop">
          {event.isSkpi && <span className="badge badge-green">{event.skpiPoints} Poin SKPI</span>}
          {isRegistered ? (
            <span className="badge badge-registered">
              <span>Sudah Terdaftar</span>
            </span>
          ) : (
            <span className={`badge ${urgencyClass}`}>{urgencyText}</span>
          )}
        </div>

        <h3 className="event-title" onClick={() => onViewDetail(event.id)}>
          {event.shortTitle || event.title}
        </h3>

        <p className="event-meta">
          {event.organizerShort} • {event.dateLabel}
        </p>

        <div className="event-location-mobile">
          <MapPinIcon size={11} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{event.location}</span>
        </div>

        {showDeadline && !isRegistered && (
          <p className="event-deadline event-deadline-desktop">
            Batas Daftar: {event.deadlineLabel}
          </p>
        )}

        {isRegistered && (
          <p className="event-registered-note event-deadline-desktop">
            E-Tiket aktif tersimpan di Riwayat Tiket
          </p>
        )}

        {/* Desktop Actions */}
        <div className="event-card-actions">
          <button
            type="button"
            className={`btn ${isRegistered ? 'btn-registered-outline' : 'btn-outline'} btn-detail`}
            onClick={() => onViewDetail(event.id)}
          >
            {isRegistered ? 'Lihat Detail & Tiket' : 'Lihat Detail & Jadwal'}
          </button>
          <button
            type="button"
            className={`btn ${isSaved ? 'btn-outline' : 'btn-secondary'}`}
            style={
              isSaved
                ? { background: 'var(--color-primary-soft)', minWidth: 104 }
                : { minWidth: 104 }
            }
            onClick={() => onToggleSave(event.id)}
          >
            {isSaved ? 'Tersimpan' : '+ Favorit'}
          </button>
        </div>

        {/* Mobile Compact Footer */}
        <div className="event-card-mobile-footer">
          <div className="event-mobile-dates">
            <div>Tanggal: {event.shortDate || event.dateLabel}</div>
            {isRegistered ? (
              <div className="event-mobile-registered">
                <span>Sudah Terdaftar</span>
              </div>
            ) : (
              <div className="event-mobile-deadline">
                Deadline: {event.deadlineCompact || event.deadlineShort}
              </div>
            )}
          </div>
          <button
            type="button"
            className={`bookmark-btn ${isSaved ? 'saved' : ''}`}
            aria-label={isSaved ? 'Hapus dari tersimpan' : 'Simpan acara'}
            onClick={(e) => {
              e.stopPropagation()
              onToggleSave(event.id)
            }}
          >
            <BookmarkIcon filled={isSaved} size={18} />
          </button>
        </div>
      </div>
    </article>
  )
}
