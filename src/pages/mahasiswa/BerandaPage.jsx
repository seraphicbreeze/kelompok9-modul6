import React, { useState } from 'react'
import { SearchIcon, ArrowRightIcon } from '../../components/Icons'
import CustomSelect from '../../components/CustomSelect'
import EventCard from '../../components/EventCard'
import EventCardSkeleton from '../../components/EventCardSkeleton'

export default function BerandaPage({
  events,
  isLoadingEvents,
  eventsError,
  onRetryLoad,
  savedIds,
  registeredIds = [],
  onToggleSave,
  onViewDetail,
  onSearchToCatalog,
  onNavigate,
}) {
  const [keyword, setKeyword] = useState('')
  const [month, setMonth] = useState('November 2026')

  const featuredIds = ['evt-ai-2026', 'evt-figma-2026', 'evt-lkti-2026']
  const featuredEvents = featuredIds
    .map((id) => events.find((e) => e.id === id))
    .filter(Boolean)

  const handleSearch = (e) => {
    e.preventDefault()
    onSearchToCatalog(keyword, month)
  }

  return (
    <div>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-content">
            <span className="hero-eyebrow">PORTAL RESMI SKPI UNTAG SURABAYA</span>
            <h1 className="hero-title">
              Temukan Seminar, Workshop &amp; Lomba Ber-SKPI Tanpa Takut Ketinggalan
            </h1>
            <p className="hero-desc">
              Semua jadwal kegiatan HIMA, BEM, UKM, dan Fakultas di UNTAG Surabaya kini terpusat di
              satu tempat dengan kepastian poin SKPI dan E-Tiket instan.
            </p>

            <form className="hero-search-bar" onSubmit={handleSearch}>
              <div className="hero-search-field">
                <SearchIcon size={17} />
                <input
                  type="text"
                  aria-label="Cari seminar, workshop, atau lomba"
                  placeholder="Cari seminar, workshop, lomba..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
              <CustomSelect
                variant="hero"
                value={month}
                onChange={setMonth}
                ariaLabel="Pilih bulan kegiatan"
                options={[
                  { value: 'November 2026', label: 'November 2026' },
                  { value: 'Desember 2026', label: 'Desember 2026' },
                  { value: 'Semua Bulan', label: 'Semua Bulan' },
                ]}
              />
              <button type="submit" className="btn btn-primary">
                Cari Kegiatan
              </button>
            </form>

            <div className="hero-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={() => onNavigate('katalog')}>
                Jelajahi Katalog Acara
              </button>
              <button type="button" className="btn btn-outline btn-lg" onClick={() => onNavigate('riwayat')}>
                Lihat Riwayat Tiket &amp; SKPI
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="container section-py">
        <div className="page-header-row" style={{ alignItems: 'flex-end' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Kegiatan Terdekat Minggu Ini</h2>
            <p className="page-subtitle">
              Seluruh kegiatan di bawah ini telah terverifikasi resmi oleh lembaga kampus UNTAG Surabaya.
            </p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => onNavigate('katalog')}>
            <span>Lihat Semua Acara</span>
            <ArrowRightIcon size={16} />
          </button>
        </div>

        {isLoadingEvents ? (
          <div className="cards-grid-3" role="status" aria-busy="true" aria-label="Memuat daftar kegiatan">
            <EventCardSkeleton />
            <EventCardSkeleton />
            <EventCardSkeleton />
          </div>
        ) : eventsError ? (
          <div className="card error-state-card" role="alert">
            <div className="error-icon-circle">!</div>
            <h3 style={{ margin: '0 0 var(--space-sm)', fontSize: 19, fontWeight: 800 }}>
              Gagal Memuat Daftar Kegiatan
            </h3>
            <p style={{ margin: '0 0 20px', maxWidth: 440, fontSize: 14, color: 'var(--color-text-secondary)' }}>
              {eventsError}
            </p>
            <button type="button" className="btn btn-primary" onClick={onRetryLoad}>
              Coba Lagi
            </button>
          </div>
        ) : (
          <div className="cards-grid-3">
            {featuredEvents.map((ev) => (
              <EventCard
                key={ev.id}
                event={ev}
                isSaved={savedIds.includes(ev.id)}
                isRegistered={registeredIds.includes(ev.id)}
                onToggleSave={onToggleSave}
                onViewDetail={onViewDetail}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
