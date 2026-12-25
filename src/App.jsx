import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import {
  CURRENT_STUDENT,
  resolveStudentByIdentifier,
  INITIAL_EVENTS,
  INITIAL_UPCOMING_TICKETS,
  INITIAL_COMPLETED_TICKETS,
  INITIAL_ORGS,
  INITIAL_USERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_PARTICIPANTS,
  INITIAL_SCAN_LOGS,
} from './data/mockData'
import {
  STORAGE_KEYS,
  loadFromStorage,
  saveToStorage,
  clearAllAppStorage,
  fetchEventsAsync,
  postRegistrationAsync,
  postHimaEventAsync,
  SESSION_KEY,
  loadSession,
  saveSession,
  clearSession,
  DEFAULT_CATALOG_FILTERS,
  loadCatalogFilters,
  saveCatalogFilters,
  clearCatalogFilters,
  parseCatalogFiltersFromSearch,
  getPathForPage,
  parseRouteFromLocation,
} from './services/eventService'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import QRModal from './components/QRModal'
import TicketPrintModal from './components/TicketPrintModal'
import ToastContainer from './components/ToastContainer'
// Halaman yang dibutuhkan saat render awal tetap diimpor langsung.
import LoginPage from './pages/mahasiswa/LoginPage'
import BerandaPage from './pages/mahasiswa/BerandaPage'
import KatalogPage from './pages/mahasiswa/KatalogPage'
import DetailAcaraPage from './pages/mahasiswa/DetailAcaraPage'

// TBT: halaman lain dimuat saat dibutuhkan (code splitting) agar JavaScript awal lebih kecil.
const PendaftaranPage = lazy(() => import('./pages/mahasiswa/PendaftaranPage'))
const RiwayatTiketPage = lazy(() => import('./pages/mahasiswa/RiwayatTiketPage'))
const ProfilPage = lazy(() => import('./pages/mahasiswa/ProfilPage'))
const PengelolaLoginPage = lazy(() => import('./pages/pengelola/PengelolaLoginPage'))
const AdminDashboardPage = lazy(() => import('./pages/pengelola/AdminDashboardPage'))
const AdminPenggunaPage = lazy(() => import('./pages/pengelola/AdminPenggunaPage'))
const AdminMonitoringPage = lazy(() => import('./pages/pengelola/AdminMonitoringPage'))
const OrgKelolaAcaraPage = lazy(() => import('./pages/pengelola/OrgKelolaAcaraPage'))
const OrgPesertaPage = lazy(() => import('./pages/pengelola/OrgPesertaPage'))
const OrgScanQRPage = lazy(() => import('./pages/pengelola/OrgScanQRPage'))

function downloadCsvFile(filename, rows) {
  const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// Halaman beranda tiap portal + halaman yang boleh dipulihkan setelah refresh (F5).
const PORTAL_HOME = {
  student: 'beranda',
  admin: 'admin-dashboard',
  organizer: 'org-kelola',
}

const RESTORABLE_PAGES = {
  student: ['beranda', 'katalog', 'riwayat', 'profil'],
  admin: ['admin-dashboard', 'admin-pengguna', 'admin-monitoring'],
  organizer: ['org-kelola', 'org-peserta', 'org-scan'],
}

// Menentukan halaman & event awal dari URL saat ini dan sesi tersimpan.
function resolveEntryState(session) {
  const route = parseRouteFromLocation(window.location)

  if (route.isPengelola) {
    if (session && (session.role === 'admin' || session.role === 'organizer')) {
      const allowed = RESTORABLE_PAGES[session.role] || []
      if (route.page && allowed.includes(route.page)) {
        return { page: route.page, eventId: null }
      }
      return {
        page: allowed.includes(session.lastPage) ? session.lastPage : PORTAL_HOME[session.role],
        eventId: null,
      }
    }
    return { page: 'pengelola-login', eventId: null }
  }

  if (session && session.role === 'student') {
    if (route.page && route.page !== 'login') {
      return { page: route.page, eventId: route.eventId }
    }
    const allowed = RESTORABLE_PAGES.student
    const restored = allowed.includes(session.lastPage) ? session.lastPage : PORTAL_HOME.student
    return { page: restored, eventId: null }
  }

  return { page: 'login', eventId: null }
}

function PageFallback() {
  return (
    <div className="page-loading" role="status" aria-live="polite">
      Memuat halaman...
    </div>
  )
}

export default function App() {
  // Sesi dibaca dari localStorage (key: user_session) saat aplikasi pertama kali dimuat.
  const [session, setSession] = useState(() => loadSession())
  const [page, setPage] = useState(() => resolveEntryState(loadSession()).page)
  const [student, setStudent] = useState(() =>
    loadFromStorage(STORAGE_KEYS.student, CURRENT_STUDENT)
  )
  const [events, setEvents] = useState(() =>
    loadFromStorage(STORAGE_KEYS.events, INITIAL_EVENTS)
  )
  const [isLoadingEvents, setIsLoadingEvents] = useState(true)
  const [eventsError, setEventsError] = useState('')

  const [savedIds, setSavedIds] = useState(() =>
    loadFromStorage(STORAGE_KEYS.savedIds, ['evt-figma-2026', 'evt-lkti-2026'])
  )
  const [upcomingTickets, setUpcomingTickets] = useState(() =>
    loadFromStorage(STORAGE_KEYS.upcomingTickets, INITIAL_UPCOMING_TICKETS)
  )
  const [completedTickets, setCompletedTickets] = useState(() =>
    loadFromStorage(STORAGE_KEYS.completedTickets, INITIAL_COMPLETED_TICKETS)
  )
  const [selectedEventId, setSelectedEventId] = useState(
    () => resolveEntryState(loadSession()).eventId || 'evt-ai-2026'
  )
  const [qrTicket, setQrTicket] = useState(null)
  const [printTicket, setPrintTicket] = useState(null)
  const [globalSearch, setGlobalSearch] = useState(() => {
    const entry = resolveEntryState(loadSession())
    if (entry.page !== 'katalog') return ''
    const fromUrl = parseCatalogFiltersFromSearch(window.location.search)
    if (fromUrl.hasParams) return fromUrl.filters.q
    return loadCatalogFilters()?.q || ''
  })
  const [catalogMonth, setCatalogMonth] = useState(() => {
    const fromUrl = parseCatalogFiltersFromSearch(window.location.search)
    if (fromUrl.hasParams) return fromUrl.filters.monthFilter
    return loadCatalogFilters()?.monthFilter || 'November 2026'
  })
  const [toasts, setToasts] = useState([])

  // Portal Pengelola states
  const [orgs, setOrgs] = useState(INITIAL_ORGS)
  const [users, setUsers] = useState(INITIAL_USERS)
  const [auditLogs, setAuditLogs] = useState(() =>
    loadFromStorage(STORAGE_KEYS.auditLogs, INITIAL_AUDIT_LOGS)
  )
  const [participants, setParticipants] = useState(() =>
    loadFromStorage(STORAGE_KEYS.participants, INITIAL_PARTICIPANTS)
  )
  const [scanLogs, setScanLogs] = useState(() =>
    loadFromStorage(STORAGE_KEYS.scanLogs, INITIAL_SCAN_LOGS)
  )
  const [checkedInCount, setCheckedInCount] = useState(() =>
    loadFromStorage(STORAGE_KEYS.checkedInCount, 64)
  )
  const [aiDriveLink, setAiDriveLink] = useState('https://drive.google.com/drive/folders/untag-ai-2026')
  const [lastScanResult, setLastScanResult] = useState({
    ok: true,
    headline: 'Tiket Valid, Kehadiran Tercatat',
    subtext: 'Token otomatis dinonaktifkan agar tidak dapat dipindai ulang.',
    name: 'Evania Junia Amanda',
    nbi: '1462400170',
    ticketCode: '#UNTAG-2026-0891',
    time: '08.45 WIB',
  })

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const addToast = useCallback((message, tone = 'success', title = '') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-2), { id, message, tone, title }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3600)
  }, [])

  const loadEvents = useCallback(async ({ simulateError = false } = {}) => {
    setIsLoadingEvents(true)
    setEventsError('')
    try {
      const data = await fetchEventsAsync({ simulateError })
      setEvents(data)
    } catch (err) {
      setEventsError(
        err?.message || 'Terjadi kendala saat memuat data kegiatan. Silakan periksa koneksi Anda.'
      )
    } finally {
      setIsLoadingEvents(false)
    }
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    loadEvents({ simulateError: params.get('error') === '1' })
  }, [loadEvents])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.events, events)
  }, [events])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.savedIds, savedIds)
  }, [savedIds])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.upcomingTickets, upcomingTickets)
  }, [upcomingTickets])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.student, student)
  }, [student])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.auditLogs, auditLogs)
  }, [auditLogs])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.participants, participants)
  }, [participants])

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.scanLogs, scanLogs)
    saveToStorage(STORAGE_KEYS.checkedInCount, checkedInCount)
  }, [scanLogs, checkedInCount])

  // Pastikan URL address bar selalu sesuai dengan halaman awal (termasuk saat refresh di root).
  useEffect(() => {
    if (page === 'katalog') return
    const targetPath = getPathForPage(page, selectedEventId)
    const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (currentFull !== targetPath) {
      window.history.replaceState(null, '', targetPath)
    }
  }, [])

  useEffect(() => {
    const syncRoute = () => {
      const next = resolveEntryState(session)
      setPage(next.page)
      if (next.eventId) {
        setSelectedEventId(next.eventId)
      }
      if (next.page === 'katalog') {
        const fromUrl = parseCatalogFiltersFromSearch(window.location.search)
        if (fromUrl.hasParams) {
          setGlobalSearch(fromUrl.filters.q)
          setCatalogMonth(fromUrl.filters.monthFilter)
        } else {
          const saved = loadCatalogFilters()
          if (saved) {
            setGlobalSearch(saved.q || '')
            setCatalogMonth(saved.monthFilter || 'November 2026')
          }
        }
      }
    }
    window.addEventListener('hashchange', syncRoute)
    window.addEventListener('popstate', syncRoute)
    return () => {
      window.removeEventListener('hashchange', syncRoute)
      window.removeEventListener('popstate', syncRoute)
    }
  }, [session])

  // Simpan halaman terakhir ke sesi, agar F5 / Lighthouse mode Navigation tidak kembali ke Login.
  useEffect(() => {
    if (!session) return
    const allowed = RESTORABLE_PAGES[session.role] || []
    if (allowed.includes(page) && session.lastPage !== page) {
      saveSession({ ...session, lastPage: page })
    }
  }, [page, session])

  // Jika sesi dihapus dari tab lain (logout di tab lain), tab ini ikut keluar.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== null && e.key !== SESSION_KEY) return
      if (loadSession() === null) {
        setSession(null)
        const isPengelola = parseRouteFromLocation(window.location).isPengelola
        const target = isPengelola ? 'pengelola-login' : 'login'
        setPage(target)
        window.history.replaceState(null, '', getPathForPage(target))
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const navigate = (nextPage, nextEventId = selectedEventId, { replace = false } = {}) => {
    const targetPath = getPathForPage(nextPage, nextEventId)
    const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (currentPath !== targetPath) {
      if (replace) {
        window.history.replaceState(null, '', targetPath)
      } else {
        window.history.pushState(null, '', targetPath)
      }
    }
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const startSession = (role, name) => {
    const next = {
      role,
      name,
      loggedInAt: new Date().toISOString(),
      lastPage: PORTAL_HOME[role],
    }
    saveSession(next)
    setSession(next)
  }

  // Logout: hapus sesi dari state DAN localStorage, tutup modal, kosongkan pencarian.
  const handleLogout = () => {
    const wasStudent = !session || session.role === 'student'
    clearSession()
    clearCatalogFilters()
    setSession(null)
    setStudent(CURRENT_STUDENT)
    setQrTicket(null)
    setPrintTicket(null)
    setGlobalSearch('')
    setCatalogMonth('November 2026')
    navigate(wasStudent ? 'login' : 'pengelola-login', selectedEventId, { replace: true })
  }

  const toggleSave = (eventId) => {
    const already = savedIds.includes(eventId)
    setSavedIds((prev) =>
      already ? prev.filter((id) => id !== eventId) : [...prev, eventId]
    )
    addToast(
      already ? 'Kegiatan dihapus dari daftar Favorit.' : 'Kegiatan disimpan ke daftar Favorit.',
      'info'
    )
  }

  const viewDetail = (eventId) => {
    setSelectedEventId(eventId)
    navigate('detail', eventId)
  }

  const startRegister = (eventId) => {
    setSelectedEventId(eventId)
    navigate('pendaftaran', eventId)
  }

  const completeRegistration = async (event, participantForm) => {
    const existing = upcomingTickets.find((t) => t.eventId === event.id)
    if (existing) {
      addToast('Anda sudah terdaftar pada kegiatan ini.', 'info')
      return existing
    }

    const ticketCode =
      event.id === 'evt-ai-2026'
        ? '#UNTAG-2026-0891'
        : `#UNTAG-2026-${Math.floor(1000 + Math.random() * 8999)}`

    const newTicket = {
      ticketCode,
      eventId: event.id,
      eventTitle: event.fullCardTitle || event.title,
      shortEventTitle: event.shortTitle || event.title,
      dateLabel: event.dateLabel,
      timeLabel: event.timeLabel.split('–')[0] + ' WIB',
      location: event.location,
      skpiPoints: event.skpiPoints,
      statusBadge: 'Terdaftar',
      statusTone: 'blue',
    }

    await postRegistrationAsync({
      ticketCode,
      eventId: event.id,
      eventTitle: event.title,
      participant: participantForm || student,
    })

    setUpcomingTickets((prev) => [newTicket, ...prev])
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === event.id
          ? { ...ev, quotaFilled: Math.min(ev.quotaTotal, ev.quotaFilled + 1) }
          : ev
      )
    )
    addToast('Pendaftaran berhasil! E-Tiket QR telah diterbitkan.', 'success')
    return newTicket
  }

  const handleResetDemoData = () => {
    clearAllAppStorage()
    setStudent(CURRENT_STUDENT)
    setEvents(INITIAL_EVENTS)
    setSavedIds(['evt-figma-2026', 'evt-lkti-2026'])
    setUpcomingTickets(INITIAL_UPCOMING_TICKETS)
    setCompletedTickets(INITIAL_COMPLETED_TICKETS)
    setAuditLogs(INITIAL_AUDIT_LOGS)
    setParticipants(INITIAL_PARTICIPANTS)
    setScanLogs(INITIAL_SCAN_LOGS)
    setCheckedInCount(64)
    loadEvents()
    addToast('Data simulasi berhasil diatur ulang ke kondisi awal.', 'info')
  }

  // Admin actions
  const approveEvent = (eventId) => {
    const target = events.find((e) => e.id === eventId)
    setEvents((prev) =>
      prev.map((ev) => (ev.id === eventId ? { ...ev, status: 'Dipublikasikan' } : ev))
    )
    if (target) {
      setAuditLogs((prev) => [
        {
          id: `log-${Date.now()}`,
          time: 'Baru saja',
          shortTime: 'Baru saja',
          actor: 'Admin PKA',
          actorRole: 'Admin',
          action: 'Persetujuan Acara',
          dashboardTitle: 'Persetujuan Acara Disimpan',
          dashboardDesc: `${target.shortTitle} • oleh Admin PKA`,
          target: target.id,
          detail: `Menyetujui publikasi acara & verifikasi ${target.skpiPoints} poin SKPI.`,
          tone: 'green',
        },
        ...prev,
      ])
      addToast(`Acara "${target.shortTitle}" disetujui & dipublikasikan.`, 'success')
    }
  }

  const rejectEvent = (eventId, reason) => {
    const target = events.find((e) => e.id === eventId)
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId ? { ...ev, status: 'Ditolak', rejectionReason: reason } : ev
      )
    )
    if (target) {
      setAuditLogs((prev) => [
        {
          id: `log-${Date.now()}`,
          time: 'Baru saja',
          shortTime: 'Baru saja',
          actor: 'Admin PKA',
          actorRole: 'Admin',
          action: 'Penolakan Acara',
          dashboardTitle: 'Pengajuan Acara Ditolak',
          dashboardDesc: `Alasan: ${reason}`,
          target: target.id,
          detail: reason,
          tone: 'red',
        },
        ...prev,
      ])
      addToast(`Pengajuan "${target.shortTitle}" ditolak.`, 'info')
    }
  }

  const addOfficialEvent = (data) => {
    const id = `evt-pka-${Date.now().toString().slice(-4)}`
    const created = {
      id,
      title: data.title.trim(),
      shortTitle: data.title.trim(),
      fullCardTitle: data.title.trim(),
      organizer: data.organizer,
      organizerShort: data.organizer,
      category: 'Seminar',
      categoryLabel: 'Seminar Nasional',
      mode: 'Seminar Luring (Tatap Muka)',
      dateLabel: data.dateLabel.trim(),
      shortDate: data.dateLabel.trim(),
      timeLabel: '09.00–12.00 WIB',
      month: 'Desember 2026',
      deadlineLabel: '10 Des 2026 • 23.59 WIB',
      deadlineShort: '10 Des 2026 (23.59 WIB)',
      deadlineCompact: '10 Des 2026',
      deadlineOrder: 10,
      location: data.location.trim(),
      skpiPoints: Number(data.skpiPoints) || 15,
      skpiField: 'Penalaran',
      isSkpi: Number(data.skpiPoints) > 0,
      quotaTotal: Number(data.quotaTotal) || 100,
      quotaFilled: 0,
      urgencyBadge: 'Kuota Tersedia',
      urgencyTone: 'blue',
      fee: 'Rp 0 (Gratis)',
      facility: 'E-Sertifikat Ber-SKPI',
      bannerType: 'ai',
      status: 'Dipublikasikan',
      submittedDate: 'Hari ini',
      description: 'Kegiatan resmi Universitas 17 Agustus 1945 Surabaya yang dikelola langsung oleh PKA.',
      terms: ['Terbuka untuk seluruh mahasiswa aktif UNTAG Surabaya (wajib NBI 10 digit).'],
    }
    setEvents((prev) => [created, ...prev])
    addToast('Kegiatan resmi PKA berhasil dipublikasikan.', 'success')
  }

  const updateUserRole = (userId, nextRole, nextOrg) => {
    const target = users.find((u) => u.id === userId)
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: nextRole, org: nextOrg } : u))
    )
    if (target) {
      setAuditLogs((prev) => [
        {
          id: `log-${Date.now()}`,
          time: 'Baru saja',
          shortTime: 'Baru saja',
          actor: 'Admin PKA',
          actorRole: 'Admin',
          action: 'Penetapan Role',
          dashboardTitle: 'Penetapan Role Pengguna',
          dashboardDesc: `${target.name} → ${nextRole} (${nextOrg})`,
          target: userId,
          detail: `Mengubah role ${target.name} menjadi ${nextRole} pada ${nextOrg}.`,
          tone: 'amber',
        },
        ...prev,
      ])
      addToast(`Role ${target.name} diperbarui menjadi ${nextRole}.`, 'success')
    }
  }

  const addOrg = ({ code, name }) => {
    setOrgs((prev) => [
      ...prev,
      { id: `org-${Date.now()}`, code: code.trim(), name: name.trim(), activeEvents: 0, managers: 1, status: 'Aktif' },
    ])
    addToast(`Organisasi ${name.trim()} berhasil ditambahkan.`, 'success')
  }

  // Organizer actions
  const submitHimaEvent = async (form) => {
    const id = `evt-hima-${Date.now().toString().slice(-4)}`
    const [datePart, locPart] = (form.scheduleLocation || 'Sabtu, 5 Des 2026 • Gedung Q Lt. 3').split('•')
    const created = {
      id,
      title: form.title,
      shortTitle: form.title,
      fullCardTitle: form.title,
      organizer: 'HIMA Teknik Informatika',
      organizerShort: 'HIMA Teknik Informatika',
      category: 'Workshop',
      categoryLabel: 'Workshop & Pelatihan',
      mode: 'Pelatihan Luring',
      dateLabel: (datePart || 'Sabtu, 5 Des 2026').trim(),
      shortDate: (datePart || '5 Des 2026').trim(),
      timeLabel: '09.00–13.00 WIB',
      month: 'Desember 2026',
      deadlineLabel: '3 Des 2026 • 23.59 WIB',
      deadlineShort: '3 Des 2026 (23.59 WIB)',
      deadlineCompact: '3 Des 2026',
      deadlineOrder: 12,
      location: (locPart || 'Gedung Q Lt. 3').trim(),
      skpiPoints: 10,
      skpiField: 'Penalaran',
      isSkpi: true,
      quotaTotal: 80,
      quotaFilled: 0,
      urgencyBadge: 'Menunggu',
      urgencyTone: 'amber',
      fee: 'Rp 0 (Gratis)',
      facility: 'E-Sertifikat Ber-SKPI',
      bannerType: 'ai',
      status: 'Menunggu',
      submittedDate: 'Hari ini',
      waLink: form.waLink,
      driveLink: form.driveLink,
      posterUrl: form.posterUrl || '',
      description: 'Pengajuan kegiatan baru dari HIMA Teknik Informatika.',
      terms: ['Terbuka untuk seluruh mahasiswa aktif UNTAG Surabaya (wajib NBI 10 digit).'],
    }
    await postHimaEventAsync(created)
    setEvents((prev) => [created, ...prev])
    addToast('Pengajuan acara dikirim ke antrean verifikasi Admin PKA.', 'success')
  }

  const manualParticipantStatus = (ticketCode, newStatus, reason) => {
    const now = '15 Nov 2026, 09.10 WIB'
    setParticipants((prev) =>
      prev.map((p) =>
        p.ticketCode === ticketCode
          ? {
              ...p,
              status: newStatus,
              checkInTime: newStatus.startsWith('Hadir') ? now : `Batal (${reason})`,
              history: [`${now} — Diubah ke ${newStatus}. Alasan: ${reason}`, ...p.history],
            }
          : p
      )
    )
    if (newStatus.startsWith('Hadir')) setCheckedInCount((c) => c + 1)
    addToast(`Status tiket ${ticketCode} diperbarui menjadi ${newStatus}.`, 'success')
  }

  const verifyTicketScan = (rawCode) => {
    const cleanCode = rawCode.trim()
    const normalized = cleanCode.startsWith('#') ? cleanCode.toUpperCase() : `#${cleanCode.toUpperCase()}`
    const person = participants.find((p) => p.ticketCode.toUpperCase() === normalized)

    if (!person) {
      setLastScanResult({
        ok: false,
        headline: 'Tiket Tidak Ditemukan',
        subtext: `Kode ${normalized} tidak terdaftar pada Seminar Nasional AI & Software Engineering.`,
        name: '-',
        nbi: '-',
        ticketCode: normalized,
        time: '-',
      })
      setScanLogs((prev) => [
        {
          id: `scan-${Date.now()}`,
          title: `Pemindaian Ditolak (${normalized})`,
          desc: 'Alasan: Kode tiket tidak ditemukan dalam daftar peserta acara',
          status: 'Ditolak',
        },
        ...prev,
      ])
      addToast(`Kode ${normalized} tidak ditemukan dalam daftar peserta.`, 'error')
      return
    }

    if (person.status.startsWith('Hadir')) {
      setLastScanResult({
        ok: false,
        headline: 'Pemindaian Ditolak — Check-in Ganda',
        subtext: `Kode QR sudah pernah dipindai pada ${person.checkInTime}.`,
        name: person.name,
        nbi: person.nbi,
        ticketCode: person.ticketCode,
        time: person.checkInTime,
      })
      setScanLogs((prev) => [
        {
          id: `scan-${Date.now()}`,
          title: `Pemindaian Ditolak (${person.ticketCode})`,
          desc: `Alasan: Kode QR sudah pernah dipindai (${person.checkInTime})`,
          status: 'Ditolak',
        },
        ...prev,
      ])
      addToast('Pemindaian ditolak: tiket sudah pernah digunakan.', 'error')
      return
    }

    const nowTime = '09.12 WIB'
    setParticipants((prev) =>
      prev.map((p) =>
        p.ticketCode === person.ticketCode
          ? {
              ...p,
              status: 'Hadir (QR)',
              checkInTime: `15 Nov 2026, ${nowTime}`,
              history: [`15 Nov 2026, ${nowTime} — Check-in QR berhasil oleh Rania Maharani`, ...p.history],
            }
          : p
      )
    )
    setCheckedInCount((c) => c + 1)
    setLastScanResult({
      ok: true,
      headline: 'Tiket Valid, Kehadiran Tercatat',
      subtext: 'Token otomatis dinonaktifkan agar tidak dapat dipindai ulang.',
      name: person.name,
      nbi: person.nbi,
      ticketCode: person.ticketCode,
      time: nowTime,
    })
    setScanLogs((prev) => [
      {
        id: `scan-${Date.now()}`,
        title: `${person.name} (${person.ticketCode})`,
        desc: 'Status kehadiran: Terdaftar → Hadir',
        status: 'Berhasil',
      },
      ...prev,
    ])
    addToast(`Check-in berhasil: ${person.name} (${person.ticketCode}).`, 'success')
  }

  const selectedEvent = events.find((e) => e.id === selectedEventId) || events[1] || events[0]
  const completedPoints = completedTickets.reduce((s, t) => s + t.skpiPoints, 0)
  const pendingAdminCount = events.filter((e) => e.status === 'Menunggu').length
  const registeredIds = [
    ...new Set([...upcomingTickets, ...completedTickets].map((t) => t.eventId)),
  ]

  const isAuthPage = page === 'login' || page === 'pengelola-login'
  const isRegistrationStep = page === 'pendaftaran'
  const portal = page.startsWith('admin-')
    ? 'admin'
    : page.startsWith('org-')
    ? 'organizer'
    : 'student'

  return (
    <div className="app-shell">
      {!isAuthPage && !isRegistrationStep && (
        <Navbar
          portal={portal}
          currentPage={page}
          onNavigate={navigate}
          onLogout={handleLogout}
          pendingCount={pendingAdminCount}
          globalSearch={globalSearch}
          onGlobalSearch={setGlobalSearch}
          student={student}
        />
      )}

      <main className="app-main">
        <Suspense fallback={<PageFallback />}>
        {page === 'login' && (
          <LoginPage
            onLoginSuccess={(identifier) => {
              const matchedStudent = resolveStudentByIdentifier(identifier)
              setStudent(matchedStudent)
              startSession('student', matchedStudent.name)
              navigate('beranda')
              addToast(`Selamat datang, ${matchedStudent.shortName}!`, 'success')
            }}
          />
        )}

        {page === 'pengelola-login' && (
          <PengelolaLoginPage
            onLoginAdmin={() => {
              startSession('admin', 'Admin PKA')
              navigate('admin-dashboard')
              addToast('Masuk sebagai Administrator PKA.', 'success')
            }}
            onLoginOrganizer={() => {
              startSession('organizer', 'Rania Maharani')
              navigate('org-kelola')
              addToast('Masuk sebagai Pengurus HIMA Teknik Informatika.', 'success')
            }}
          />
        )}

        {page === 'beranda' && (
          <BerandaPage
            events={events}
            isLoadingEvents={isLoadingEvents}
            eventsError={eventsError}
            onRetryLoad={() => loadEvents()}
            savedIds={savedIds}
            registeredIds={registeredIds}
            onToggleSave={toggleSave}
            onViewDetail={viewDetail}
            onSearchToCatalog={(kw, m) => {
              const nextFilters = {
                ...DEFAULT_CATALOG_FILTERS,
                monthFilter: m || DEFAULT_CATALOG_FILTERS.monthFilter,
                q: kw || '',
              }
              saveCatalogFilters(nextFilters)
              setGlobalSearch(kw)
              setCatalogMonth(m)
              navigate('katalog')
            }}
            onNavigate={navigate}
            completedPoints={completedPoints}
            targetPoints={student.skpiTarget}
          />
        )}

        {page === 'katalog' && (
          <KatalogPage
            events={events}
            isLoadingEvents={isLoadingEvents}
            eventsError={eventsError}
            onRetryLoad={() => loadEvents()}
            savedIds={savedIds}
            registeredIds={registeredIds}
            onToggleSave={toggleSave}
            onViewDetail={viewDetail}
            globalSearch={globalSearch}
            onGlobalSearch={setGlobalSearch}
            initialMonth={catalogMonth}
          />
        )}

        {page === 'detail' && selectedEvent && (
          <DetailAcaraPage
            event={selectedEvent}
            isSaved={savedIds.includes(selectedEvent.id)}
            isRegistered={registeredIds.includes(selectedEvent.id)}
            onToggleSave={toggleSave}
            onBack={() => navigate('katalog')}
            onStartRegister={startRegister}
            onGoRiwayat={() => navigate('riwayat')}
          />
        )}

        {page === 'pendaftaran' && selectedEvent && (
          <PendaftaranPage
            event={selectedEvent}
            student={student}
            onBackToDetail={() => navigate('detail')}
            onCompleteRegistration={completeRegistration}
            onGoRiwayat={() => navigate('riwayat')}
            onGoBeranda={() => navigate('beranda')}
            onDownloadTicket={(t) => setPrintTicket(t)}
          />
        )}

        {page === 'riwayat' && (
          <RiwayatTiketPage
            upcomingTickets={upcomingTickets}
            completedTickets={completedTickets}
            savedEvents={events.filter((e) => savedIds.includes(e.id))}
            registeredIds={registeredIds}
            student={student}
            onOpenQR={(t) => setQrTicket(t)}
            onViewDetail={viewDetail}
            onToggleSave={toggleSave}
          />
        )}

        {page === 'profil' && (
          <ProfilPage
            student={student}
            completedTickets={completedTickets}
            upcomingTickets={upcomingTickets}
            savedCount={savedIds.length}
            onUpdateStudent={(patch) => {
              setStudent((prev) => ({ ...prev, ...patch }))
              addToast('Perubahan profil & preferensi berhasil disimpan.', 'success')
            }}
            onResetDemoData={handleResetDemoData}
            onNavigate={navigate}
            onLogout={handleLogout}
          />
        )}

        {page === 'admin-dashboard' && (
          <AdminDashboardPage
            events={events}
            auditLogs={auditLogs}
            onApproveEvent={approveEvent}
            onRejectEvent={rejectEvent}
            onAddOfficialEvent={addOfficialEvent}
            onExportCsv={() => {
              downloadCsvFile('rekap-acara-untag-event-hub.csv', [
                ['ID', 'Judul', 'Organisasi', 'Jadwal', 'SKPI', 'Kuota', 'Status'],
                ...events.map((e) => [
                  e.id,
                  e.title,
                  e.organizerShort,
                  e.dateLabel,
                  e.skpiPoints,
                  `${e.quotaFilled}/${e.quotaTotal}`,
                  e.status,
                ]),
              ])
              addToast('Rekap CSV kegiatan berhasil diunduh.', 'info')
            }}
            onNavigate={navigate}
          />
        )}

        {page === 'admin-pengguna' && (
          <AdminPenggunaPage
            orgs={orgs}
            users={users}
            onUpdateUserRole={updateUserRole}
            onAddOrg={addOrg}
          />
        )}

        {page === 'admin-monitoring' && (
          <AdminMonitoringPage
            events={events}
            auditLogs={auditLogs}
            onApproveEvent={approveEvent}
            onExportAuditCsv={() => {
              downloadCsvFile('audit-log-untag-event-hub.csv', [
                ['Waktu', 'Aktor', 'Role', 'Aksi', 'Target', 'Keterangan'],
                ...auditLogs.map((l) => [l.time, l.actor, l.actorRole, l.action, l.target, l.detail]),
              ])
              addToast('Audit log CSV berhasil diunduh.', 'info')
            }}
          />
        )}

        {page === 'org-kelola' && (
          <OrgKelolaAcaraPage
            events={events}
            checkedInCount={checkedInCount}
            onSubmitNewEvent={submitHimaEvent}
            onSaveDraft={(draft) => {
              saveToStorage(STORAGE_KEYS.draftEvent, draft)
              addToast('Draft pengajuan acara tersimpan di perangkat.', 'info')
            }}
            onNavigate={navigate}
          />
        )}

        {page === 'org-peserta' && (
          <OrgPesertaPage
            participants={participants}
            driveLink={aiDriveLink}
            onSaveDriveLink={(url) => {
              setAiDriveLink(url)
              addToast('Tautan Drive E-Sertifikat berhasil diperbarui.', 'success')
            }}
            onManualStatusChange={manualParticipantStatus}
            onExportCsv={() => {
              downloadCsvFile('peserta-seminar-ai-untag.csv', [
                ['Nama', 'Email', 'NBI', 'Kode Tiket', 'Status', 'Waktu Check-in'],
                ...participants.map((p) => [p.name, p.email, p.nbi, p.ticketCode, p.status, p.checkInTime]),
              ])
              addToast('Daftar peserta CSV berhasil diunduh.', 'info')
            }}
            onNavigate={navigate}
          />
        )}

        {page === 'org-scan' && (
          <OrgScanQRPage
            scanLogs={scanLogs}
            lastScanResult={lastScanResult}
            checkedInCount={checkedInCount}
            onVerifyTicket={verifyTicketScan}
            onNavigate={navigate}
          />
        )}
        </Suspense>
      </main>

      {!isAuthPage && !isRegistrationStep && portal === 'student' && (
        <Footer onNavigate={navigate} />
      )}

      <QRModal
        ticket={qrTicket}
        student={student}
        onClose={() => setQrTicket(null)}
        onDownload={(t) => {
          setQrTicket(null)
          setPrintTicket(t)
        }}
      />

      <TicketPrintModal
        ticket={printTicket}
        student={student}
        onClose={() => setPrintTicket(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
