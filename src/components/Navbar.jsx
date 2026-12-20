import React, { useState } from 'react'
import { SearchIcon, MenuIcon, CloseIcon } from './Icons'

export default function Navbar({
  portal,
  currentPage,
  onNavigate,
  onLogout,
  pendingCount = 2,
  globalSearch = '',
  onGlobalSearch,
  student,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)

  const handleNav = (page) => {
    onNavigate(page)
    setDrawerOpen(false)
    setMobileSearchOpen(false)
  }

  const studentNav = [
    { id: 'beranda', label: 'Beranda' },
    { id: 'katalog', label: 'Katalog Acara' },
    { id: 'riwayat', label: 'Riwayat Tiket' },
  ]

  const adminNav = [
    { id: 'admin-dashboard', label: 'Dashboard & Persetujuan', badge: pendingCount },
    { id: 'admin-pengguna', label: 'Pengguna & Organisasi' },
    { id: 'admin-monitoring', label: 'Monitoring & Audit' },
  ]

  const organizerNav = [
    { id: 'org-kelola', label: 'Kelola Acara HIMA' },
    { id: 'org-peserta', label: 'Daftar Peserta' },
    { id: 'org-scan', label: 'Scan QR Check-in' },
  ]

  const navItems =
    portal === 'admin' ? adminNav : portal === 'organizer' ? organizerNav : studentNav

  const homeTarget =
    portal === 'admin' ? 'admin-dashboard' : portal === 'organizer' ? 'org-kelola' : 'beranda'

  const roleBadge =
    portal === 'admin'
      ? { text: 'ADMIN PKA', cls: 'badge-red' }
      : portal === 'organizer'
      ? { text: 'PENGURUS HIMA', cls: 'badge-amber' }
      : null

  const profileInfo =
    portal === 'admin'
      ? { initials: 'AK', name: 'Admin PKA' }
      : portal === 'organizer'
      ? { initials: 'RM', name: 'Rania Maharani' }
      : { initials: student.initials, name: student.shortName }

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <div className="navbar-left">
            <button
              type="button"
              className="icon-btn hamburger-btn"
              aria-label="Buka menu navigasi"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <MenuIcon size={21} />
            </button>

            <button type="button" className="brand-btn" onClick={() => handleNav(homeTarget)}>
              <img
                src="/logo-untag-72.webp"
                alt="Logo UNTAG Surabaya"
                width="34"
                height="34"
                decoding="async"
              />
              <span>
                <span className="brand-accent">UNTAG</span> Event Hub
              </span>
            </button>

            {roleBadge && (
              <span className={`badge ${roleBadge.cls} navbar-desktop-only`}>{roleBadge.text}</span>
            )}

            <nav className="nav-links" aria-label="Navigasi Utama">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-link ${currentPage === item.id ? 'active' : ''}`}
                  onClick={() => handleNav(item.id)}
                >
                  <span>{item.label}</span>
                  {item.badge > 0 && <span className="nav-count-pill">{item.badge}</span>}
                </button>
              ))}
            </nav>
          </div>

          <div className="navbar-right">
            {portal === 'student' && (
              <>
                <form
                  className="nav-search"
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleNav('katalog')
                  }}
                >
                  <SearchIcon size={15} />
                  <input
                    type="text"
                    aria-label="Cari kegiatan"
                    placeholder="Cari Kegiatan..."
                    value={globalSearch}
                    onChange={(e) => onGlobalSearch && onGlobalSearch(e.target.value)}
                  />
                  {globalSearch && (
                    <button
                      type="button"
                      className="search-clear-btn"
                      aria-label="Hapus kata kunci pencarian"
                      onClick={() => onGlobalSearch && onGlobalSearch('')}
                    >
                      <CloseIcon size={13} />
                    </button>
                  )}
                </form>

                <button
                  type="button"
                  className={`icon-btn mobile-search-toggle ${globalSearch.trim() ? 'has-active' : ''}`}
                  aria-label={
                    globalSearch.trim()
                      ? `Cari kegiatan (aktif: ${globalSearch.trim()})`
                      : 'Cari kegiatan'
                  }
                  onClick={() => setMobileSearchOpen((v) => !v)}
                >
                  <SearchIcon size={19} />
                  {globalSearch.trim() && <span className="filter-active-dot" />}
                </button>
              </>
            )}

            {portal === 'student' ? (
              <button
                type="button"
                className={`user-pill ${currentPage === 'profil' ? 'active' : ''}`}
                onClick={() => handleNav('profil')}
                title="Profil & Pengaturan Mahasiswa"
              >
                <span className="user-avatar">{profileInfo.initials}</span>
                <span>{profileInfo.name}</span>
              </button>
            ) : (
              <div className="user-pill">
                <span className="user-avatar">{profileInfo.initials}</span>
                <span className="navbar-desktop-only">{profileInfo.name}</span>
              </div>
            )}

            {portal !== 'student' && (
              <button
                type="button"
                className="btn btn-ghost btn-sm navbar-desktop-only"
                onClick={onLogout}
              >
                Keluar
              </button>
            )}
          </div>
        </div>

        {portal === 'student' && mobileSearchOpen && (
          <div className="mobile-search-bar open">
            <form
              className="input-wrap"
              style={{ height: 40 }}
              onSubmit={(e) => {
                e.preventDefault()
                handleNav('katalog')
              }}
            >
              <SearchIcon size={16} />
              <input
                type="text"
                placeholder="Cari seminar, workshop, lomba..."
                autoFocus
                aria-label="Cari seminar, workshop, atau lomba"
                value={globalSearch}
                onChange={(e) => onGlobalSearch && onGlobalSearch(e.target.value)}
              />
              {globalSearch && (
                <button
                  type="button"
                  className="search-clear-btn"
                  aria-label="Hapus kata kunci pencarian"
                  onClick={() => onGlobalSearch && onGlobalSearch('')}
                >
                  <CloseIcon size={14} />
                </button>
              )}
              <button type="submit" className="btn btn-primary btn-sm">
                Cari
              </button>
            </form>
          </div>
        )}
      </header>

      {drawerOpen && (
        <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <aside className="mobile-drawer" onClick={(e) => e.stopPropagation()} aria-label="Menu Mobile">
            <div className="drawer-header">
              <div className="brand-btn" style={{ fontSize: 15 }}>
                <img
                  src="/logo-untag-72.webp"
                  alt="Logo UNTAG"
                  width="28"
                  height="28"
                  loading="lazy"
                  decoding="async"
                  style={{ width: 28, height: 28 }}
                />
                <span>
                  <span className="brand-accent">UNTAG</span> Event Hub
                </span>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Tutup menu"
                onClick={() => setDrawerOpen(false)}
              >
                <CloseIcon size={18} />
              </button>
            </div>

            {roleBadge && (
              <div>
                <span className={`badge ${roleBadge.cls}`}>{roleBadge.text}</span>
              </div>
            )}

            <nav className="drawer-nav">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-link ${currentPage === item.id ? 'active' : ''}`}
                  onClick={() => handleNav(item.id)}
                >
                  <span>{item.label}</span>
                  {item.badge > 0 && <span className="nav-count-pill">{item.badge}</span>}
                </button>
              ))}
              {portal === 'student' && (
                <button
                  type="button"
                  className={`nav-link ${currentPage === 'profil' ? 'active' : ''}`}
                  onClick={() => handleNav('profil')}
                >
                  <span>Profil &amp; Progres SKPI</span>
                </button>
              )}
            </nav>

            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', paddingTop: 14, borderTop: '1px solid var(--color-border)' }}>
              <button
                type="button"
                className={portal === 'student' ? 'btn btn-secondary btn-block' : 'btn btn-primary btn-block'}
                onClick={() => {
                  setDrawerOpen(false)
                  onLogout()
                }}
              >
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
