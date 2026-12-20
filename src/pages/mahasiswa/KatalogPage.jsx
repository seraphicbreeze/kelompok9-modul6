import React, { useEffect, useMemo, useState } from 'react'
import EventCard from '../../components/EventCard'
import EventCardSkeleton from '../../components/EventCardSkeleton'
import { SearchIcon, SlidersIcon, CloseIcon } from '../../components/Icons'
import CustomSelect from '../../components/CustomSelect'
import {
  DEFAULT_CATALOG_FILTERS,
  loadCatalogFilters,
  parseCatalogFiltersFromSearch,
  saveCatalogFilters,
  syncCatalogUrl,
} from '../../services/eventService'

const CATEGORY_KEYS = ['Seminar', 'Workshop', 'Lomba']

function resolveInitialFilters(initialMonth) {
  const fromUrl = parseCatalogFiltersFromSearch(window.location.search)
  if (fromUrl.hasParams) return fromUrl.filters

  const fromSession = loadCatalogFilters()
  if (fromSession) return fromSession

  return {
    ...DEFAULT_CATALOG_FILTERS,
    monthFilter: initialMonth || DEFAULT_CATALOG_FILTERS.monthFilter,
  }
}

export default function KatalogPage({
  events,
  isLoadingEvents,
  eventsError,
  onRetryLoad,
  savedIds,
  registeredIds = [],
  onToggleSave,
  onViewDetail,
  globalSearch,
  onGlobalSearch,
  initialMonth = 'November 2026',
}) {
  const [initialFilters] = useState(() => resolveInitialFilters(initialMonth))

  const [activeTab, setActiveTab] = useState(initialFilters.activeTab)
  const [sortBy, setSortBy] = useState(initialFilters.sortBy)
  const [skpiFilter, setSkpiFilter] = useState(initialFilters.skpiFilter)
  const [selectedCats, setSelectedCats] = useState(initialFilters.selectedCats)
  const [monthFilter, setMonthFilter] = useState(initialFilters.monthFilter)
  const [onlyAvailable, setOnlyAvailable] = useState(initialFilters.onlyAvailable)
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)

  useEffect(() => {
    const snapshot = {
      activeTab,
      sortBy,
      skpiFilter,
      selectedCats,
      monthFilter,
      onlyAvailable,
      q: globalSearch || '',
    }
    saveCatalogFilters(snapshot)
    syncCatalogUrl(snapshot)
  }, [activeTab, sortBy, skpiFilter, selectedCats, monthFilter, onlyAvailable, globalSearch])

  const publishedEvents = useMemo(
    () => events.filter((ev) => ev.status === 'Dipublikasikan'),
    [events]
  )

  const hasCustomFilter =
    activeTab !== 'Semua Acara' ||
    skpiFilter !== 'skpi' ||
    !selectedCats.Seminar ||
    !selectedCats.Workshop ||
    !selectedCats.Lomba ||
    monthFilter !== 'November 2026' ||
    !onlyAvailable ||
    sortBy !== 'deadline'

  const handleSelectTab = (tab) => {
    setActiveTab(tab)
    if (tab === 'Semua Acara') {
      setSelectedCats({ Seminar: true, Workshop: true, Lomba: true })
    } else {
      setSelectedCats({
        Seminar: tab === 'Seminar',
        Workshop: tab === 'Workshop',
        Lomba: tab === 'Lomba',
      })
    }
  }

  const toggleCat = (key) => {
    const nextCats = { ...selectedCats, [key]: !selectedCats[key] }
    setSelectedCats(nextCats)
    const checked = CATEGORY_KEYS.filter((cat) => nextCats[cat])
    setActiveTab(checked.length === 1 ? checked[0] : 'Semua Acara')
  }

  const resetFilters = () => {
    setActiveTab(DEFAULT_CATALOG_FILTERS.activeTab)
    setSortBy(DEFAULT_CATALOG_FILTERS.sortBy)
    setSkpiFilter(DEFAULT_CATALOG_FILTERS.skpiFilter)
    setSelectedCats({ ...DEFAULT_CATALOG_FILTERS.selectedCats })
    setMonthFilter(DEFAULT_CATALOG_FILTERS.monthFilter)
    setOnlyAvailable(DEFAULT_CATALOG_FILTERS.onlyAvailable)
    if (onGlobalSearch) onGlobalSearch('')
    setMobileFilterOpen(false)
  }

  const filteredEvents = useMemo(() => {
    const q = (globalSearch || '').trim().toLowerCase()
    const list = publishedEvents.filter((ev) => {
      if (skpiFilter === 'skpi' && !ev.isSkpi) return false
      if (activeTab !== 'Semua Acara' && ev.category !== activeTab) return false
      if (!selectedCats[ev.category]) return false
      if (monthFilter !== 'Semua Bulan' && ev.month !== monthFilter) return false
      if (onlyAvailable && ev.quotaFilled >= ev.quotaTotal) return false
      if (q) {
        const hay = `${ev.title} ${ev.organizer} ${ev.category} ${ev.description} ${ev.location}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'skpi') return b.skpiPoints - a.skpiPoints
      if (sortBy === 'kuota') return (b.quotaTotal - b.quotaFilled) - (a.quotaTotal - a.quotaFilled)
      return a.deadlineOrder - b.deadlineOrder
    })
  }, [publishedEvents, skpiFilter, activeTab, selectedCats, monthFilter, onlyAvailable, globalSearch, sortBy])

  const trimmedSearch = (globalSearch || '').trim()

  const renderFilterFields = (isDrawer = false) => (
    <>
      <div className="filter-group" style={isDrawer ? { marginTop: 'var(--space-xs)' } : undefined}>
        <p className="filter-group-title">Status SKPI</p>
        <label className="filter-option">
          <input
            type="radio"
            name={isDrawer ? 'skpi-mobile' : 'skpi-desktop'}
            checked={skpiFilter === 'skpi'}
            onChange={() => setSkpiFilter('skpi')}
          />
          <span>Hanya Kegiatan Ber-SKPI</span>
        </label>
        <label className="filter-option">
          <input
            type="radio"
            name={isDrawer ? 'skpi-mobile' : 'skpi-desktop'}
            checked={skpiFilter === 'all'}
            onChange={() => setSkpiFilter('all')}
          />
          <span>Semua Kegiatan Umum</span>
        </label>
      </div>

      <div className="filter-group">
        <p className="filter-group-title">Kategori Kegiatan</p>
        <label className="filter-option">
          <input type="checkbox" checked={selectedCats.Seminar} onChange={() => toggleCat('Seminar')} />
          <span>Seminar Nasional</span>
        </label>
        <label className="filter-option">
          <input type="checkbox" checked={selectedCats.Workshop} onChange={() => toggleCat('Workshop')} />
          <span>Workshop &amp; Pelatihan</span>
        </label>
        <label className="filter-option">
          <input type="checkbox" checked={selectedCats.Lomba} onChange={() => toggleCat('Lomba')} />
          <span>Lomba &amp; Kompetisi</span>
        </label>
      </div>

      <div className="filter-group">
        <p className="filter-group-title">Bulan Pelaksanaan</p>
        <CustomSelect
          value={monthFilter}
          onChange={setMonthFilter}
          ariaLabel="Pilih bulan pelaksanaan"
          options={[
            { value: 'November 2026', label: 'November 2026' },
            { value: 'Desember 2026', label: 'Desember 2026' },
            { value: 'Semua Bulan', label: 'Semua Bulan' },
          ]}
        />
      </div>

      <div className="filter-group">
        <label className="filter-option">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
          />
          <span>Tampilkan yang masih ada kuota</span>
        </label>
      </div>
    </>
  )

  return (
    <div className="container section-py">
      <div className="catalog-header-row">
        <div style={{ minWidth: 0 }}>
          <h1 className="page-title">Katalog Kegiatan Kampus</h1>
          <p className="page-subtitle">
            Saring kegiatan berdasarkan status SKPI, kategori, dan bulan pelaksanaan agar sesuai jadwal kuliah.
          </p>
        </div>

        <button
          type="button"
          className={`mobile-filter-icon-btn ${hasCustomFilter ? 'has-active' : ''}`}
          aria-label="Buka sidebar filter"
          title="Filter Penyaringan"
          onClick={() => setMobileFilterOpen(true)}
        >
          <SlidersIcon size={18} />
          {hasCustomFilter && <span className="filter-active-dot" />}
        </button>
      </div>

      <div className="catalog-layout">
        <aside className="card filter-sidebar desktop-filter-sidebar" aria-label="Filter Penyaringan">
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Filter Penyaringan</h2>
          {renderFilterFields(false)}
          <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={() => {
                document.querySelector('.catalog-main')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
            >
              Terapkan Filter
            </button>
            <button type="button" className="btn btn-ghost btn-block" onClick={resetFilters}>
              Atur Ulang Filter
            </button>
          </div>
        </aside>

        <div className="catalog-main">
          <div className="catalog-toolbar">
            <div className="catalog-pills-scroll">
              {['Semua Acara', 'Seminar', 'Workshop', 'Lomba'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`pill-chip ${activeTab === tab ? 'active' : ''}`}
                  onClick={() => handleSelectTab(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="catalog-meta-row">
              <span className="catalog-count-text">
                {isLoadingEvents ? (
                  'Memuat katalog...'
                ) : (
                  <>
                    Menampilkan <strong>{filteredEvents.length}</strong> kegiatan
                  </>
                )}
              </span>
              <CustomSelect
                variant="compact"
                align="right"
                value={sortBy}
                onChange={setSortBy}
                ariaLabel="Urutkan kegiatan"
                options={[
                  { value: 'deadline', label: 'Deadline Terdekat' },
                  { value: 'skpi', label: 'Poin SKPI Tertinggi' },
                  { value: 'kuota', label: 'Sisa Kuota Terbanyak' },
                ]}
              />
            </div>

            {trimmedSearch && (
              <div className="catalog-active-search-bar" role="status" aria-live="polite">
                <span className="catalog-active-search-label">
                  <SearchIcon size={14} />
                  <span>
                    Pencarian aktif: <strong>&ldquo;{trimmedSearch}&rdquo;</strong> ({filteredEvents.length} hasil)
                  </span>
                </span>
                <button
                  type="button"
                  className="catalog-search-clear-chip"
                  onClick={() => onGlobalSearch && onGlobalSearch('')}
                  aria-label={`Hapus kata kunci pencarian ${trimmedSearch}`}
                >
                  <span>Hapus</span>
                  <CloseIcon size={13} />
                </button>
              </div>
            )}
          </div>

          {isLoadingEvents ? (
            <div className="cards-grid-2" role="status" aria-busy="true" aria-label="Memuat daftar katalog kegiatan">
              <EventCardSkeleton />
              <EventCardSkeleton />
              <EventCardSkeleton />
              <EventCardSkeleton />
            </div>
          ) : eventsError ? (
            <div className="card error-state-card" role="alert">
              <div className="error-icon-circle">!</div>
              <h2 style={{ margin: '0 0 var(--space-sm)', fontSize: 20, fontWeight: 800 }}>
                Gagal Memuat Data Katalog
              </h2>
              <p style={{ margin: '0 0 20px', maxWidth: 440, fontSize: 14, color: 'var(--color-text-secondary)' }}>
                {eventsError}
              </p>
              <button type="button" className="btn btn-primary" onClick={onRetryLoad}>
                Coba Lagi
              </button>
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="card empty-state-card">
              <div className="empty-icon-circle">
                <SearchIcon size={28} />
              </div>
              <h2 style={{ margin: '0 0 10px', fontSize: 21, fontWeight: 800 }}>
                Tidak Ada Kegiatan yang Cocok
              </h2>
              <p style={{ margin: '0 0 22px', maxWidth: 460, fontSize: 14, color: 'var(--color-text-secondary)' }}>
                Belum ada kegiatan ber-SKPI yang sesuai dengan kombinasi filter atau kata kunci Anda.
                Coba hapus sebagian filter atau tampilkan semua kegiatan bulan ini.
              </p>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  gap: 'var(--space-sm)',
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-surface-faint)',
                  marginBottom: 'var(--space-lg)',
                }}
              >
                <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--color-text-muted)' }}>
                  FILTER AKTIF:
                </span>
                {trimmedSearch && (
                  <span className="badge badge-red">Kata kunci: &quot;{trimmedSearch}&quot;</span>
                )}
                <span className="badge badge-blue">Bulan: {monthFilter}</span>
                <span className="badge badge-green">
                  Status: {skpiFilter === 'skpi' ? 'Ber-SKPI' : 'Semua'}
                </span>
              </div>

              <button type="button" className="btn btn-primary btn-lg" onClick={resetFilters}>
                Reset Filter &amp; Tampilkan Semua Kegiatan
              </button>
            </div>
          ) : (
            <div className="cards-grid-2">
              {filteredEvents.map((ev) => (
                <EventCard
                  key={ev.id}
                  event={ev}
                  isSaved={savedIds.includes(ev.id)}
                  isRegistered={registeredIds.includes(ev.id)}
                  onToggleSave={onToggleSave}
                  onViewDetail={onViewDetail}
                  showDeadline
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {mobileFilterOpen && (
        <div
          className="filter-drawer-backdrop"
          onClick={() => setMobileFilterOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Sidebar Filter Penyaringan"
        >
          <aside className="filter-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Filter Penyaringan</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Tutup sidebar filter"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <div className="filter-drawer-body">{renderFilterFields(true)}</div>

            <div className="filter-drawer-footer">
              <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                Atur Ulang
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setMobileFilterOpen(false)}
              >
                Terapkan Filter
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
