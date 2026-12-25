const STORAGE_PREFIX = 'untag_event_hub_v8_'

export const STORAGE_KEYS = {
  events: `${STORAGE_PREFIX}events`,
  upcomingTickets: `${STORAGE_PREFIX}upcoming_tickets`,
  completedTickets: `${STORAGE_PREFIX}completed_tickets`,
  savedIds: `${STORAGE_PREFIX}saved_ids`,
  auditLogs: `${STORAGE_PREFIX}audit_logs`,
  participants: `${STORAGE_PREFIX}participants`,
  scanLogs: `${STORAGE_PREFIX}scan_logs`,
  checkedInCount: `${STORAGE_PREFIX}checked_in_count`,
  student: `${STORAGE_PREFIX}student`,
  draftEvent: `${STORAGE_PREFIX}hima_draft`,
}

// ---------------------------------------------------------------------------
// Sesi login (persisten lewat localStorage).
// Key sengaja dibuat sederhana: "user_session". Kata sandi TIDAK pernah disimpan.
// ---------------------------------------------------------------------------
export const SESSION_KEY = 'user_session'
export const SESSION_ROLES = ['student', 'admin', 'organizer']

export function loadSession() {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !SESSION_ROLES.includes(parsed.role)) {
      window.localStorage.removeItem(SESSION_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function saveSession(session) {
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    // Abaikan jika storage penuh / mode privat
  }
}

export function clearSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY)
  } catch {
    // Abaikan
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '')
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '')
  .trim()
  .replace(/\/rest\/v1\/?$/, '')
  .replace(/\/$/, '')
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()
const HAS_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

function getSupabaseHeaders() {
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Accept: 'application/json',
  }
  if (SUPABASE_ANON_KEY.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`
  }
  return headers
}

export function getDataSourceLabel() {
  if (HAS_SUPABASE) {
    return 'Supabase PostgreSQL (REST API) + localStorage'
  }
  return API_BASE_URL
    ? `REST API (${API_BASE_URL}) + localStorage`
    : 'JSON Asinkron (/data/events.json) + localStorage'
}

export function loadFromStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function saveToStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Abaikan jika storage penuh / mode privat
  }
}

export function clearAllAppStorage() {
  try {
    Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k))
  } catch {
    // Abaikan
  }
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

async function fetchRemoteEvents() {
  if (HAS_SUPABASE) {
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/events?select=*&order=deadlineOrder.asc`, {
        headers: getSupabaseHeaders(),
      })
      if (!response.ok) {
        throw new Error(`Supabase HTTP ${response.status}`)
      }
      const rows = await response.json()
      if (Array.isArray(rows) && rows.length > 0) {
        return rows
      }
      throw new Error('Data dari Supabase kosong.')
    } catch (supabaseErr) {
      console.warn('Gagal mengambil data dari Supabase, beralih ke cadangan lokal:', supabaseErr)
    }
  }

  const endpoint = API_BASE_URL ? `${API_BASE_URL}/events` : '/data/events.json'
  const response = await fetch(endpoint, {
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw new Error(`Gagal memuat data kegiatan (HTTP ${response.status}).`)
  }

  return await response.json()
}

export async function fetchEventsAsync({ simulateError = false } = {}) {
  if (!HAS_SUPABASE) {
    await wait(550)
  }

  if (simulateError) {
    throw new Error('Simulasi gangguan koneksi server saat mengambil daftar kegiatan.')
  }

  const remoteEvents = await fetchRemoteEvents()
  if (!Array.isArray(remoteEvents)) {
    throw new Error('Format data kegiatan dari server tidak valid.')
  }

  const storedEvents = loadFromStorage(STORAGE_KEYS.events, null)
  if (Array.isArray(storedEvents) && storedEvents.length > 0) {
    const storedMap = new Map(storedEvents.map((item) => [item.id, item]))
    const merged = remoteEvents.map((ev) => storedMap.get(ev.id) || ev)
    storedEvents.forEach((ev) => {
      if (!remoteEvents.some((r) => r.id === ev.id)) {
        merged.unshift(ev)
      }
    })
    saveToStorage(STORAGE_KEYS.events, merged)
    return merged
  }

  saveToStorage(STORAGE_KEYS.events, remoteEvents)
  return remoteEvents
}

export async function uploadPosterAsync(file) {
  if (!file) return ''

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Format poster harus JPG, PNG, atau WebP.')
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Ukuran file poster maksimal 2 MB.')
  }
  if (!HAS_SUPABASE) {
    throw new Error('Konfigurasi Supabase belum tersedia untuk unggah poster.')
  }

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
  const fileName = `poster-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`

  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/posters/${fileName}`, {
    method: 'POST',
    headers: {
      ...getSupabaseHeaders(),
      'Content-Type': file.type,
    },
    body: file,
  })

  if (!response.ok) {
    const errText = await response.text().catch(() => '')
    throw new Error(`Gagal mengunggah poster (HTTP ${response.status}). ${errText}`)
  }

  return `${SUPABASE_URL}/storage/v1/object/public/posters/${fileName}`
}

export async function postRegistrationAsync(payload) {
  if (HAS_SUPABASE) {
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/registrations`, {
        method: 'POST',
        headers: {
          ...getSupabaseHeaders(),
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify(payload),
      })
      if (!response.ok) {
        throw new Error(`Supabase HTTP ${response.status}`)
      }
      const rows = await response.json()
      return Array.isArray(rows) ? rows[0] : rows
    } catch (err) {
      console.warn('Gagal menyimpan pendaftaran ke Supabase, memakai penyimpanan lokal:', err)
      return { ok: true, savedAt: new Date().toISOString(), fallback: true, ...payload }
    }
  }

  await wait(650)

  if (API_BASE_URL) {
    const response = await fetch(`${API_BASE_URL}/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!response.ok) {
      throw new Error(`Gagal mengirim pendaftaran ke server (HTTP ${response.status}).`)
    }
    return await response.json()
  }

  return { ok: true, savedAt: new Date().toISOString(), ...payload }
}

export async function postHimaEventAsync(payload) {
  if (HAS_SUPABASE) {
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/events`, {
        method: 'POST',
        headers: {
          ...getSupabaseHeaders(),
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify(payload),
      })
      if (!response.ok) {
        throw new Error(`Supabase HTTP ${response.status}`)
      }
      const rows = await response.json()
      return Array.isArray(rows) ? rows[0] : rows
    } catch (err) {
      console.warn('Gagal menyimpan pengajuan acara ke Supabase, memakai penyimpanan lokal:', err)
      return { ok: true, createdAt: new Date().toISOString(), fallback: true, ...payload }
    }
  }

  await wait(650)

  if (API_BASE_URL) {
    const response = await fetch(`${API_BASE_URL}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!response.ok) {
      throw new Error(`Gagal mengirim pengajuan acara ke server (HTTP ${response.status}).`)
    }
    return await response.json()
  }

  return { ok: true, createdAt: new Date().toISOString(), ...payload }
}

// ---------------------------------------------------------------------------
// Persistensi Filter Katalog (URL query parameters + sessionStorage)
// ---------------------------------------------------------------------------
const CATALOG_FILTER_SESSION_KEY = `${STORAGE_PREFIX}catalog_filters`
const CATALOG_QUERY_KEYS = ['category', 'cats', 'month', 'skpi', 'available', 'sort', 'q']
const VALID_CATEGORIES = ['Seminar', 'Workshop', 'Lomba']
const VALID_MONTHS = ['November 2026', 'Desember 2026', 'Semua Bulan']
const VALID_SORTS = ['deadline', 'skpi', 'kuota']

export const DEFAULT_CATALOG_FILTERS = {
  activeTab: 'Semua Acara',
  sortBy: 'deadline',
  skpiFilter: 'skpi',
  selectedCats: {
    Seminar: true,
    Workshop: true,
    Lomba: true,
  },
  monthFilter: 'November 2026',
  onlyAvailable: true,
  q: '',
}

export function normalizeCatalogTab(raw) {
  const clean = (raw || '').trim().toLowerCase()
  return VALID_CATEGORIES.find((cat) => cat.toLowerCase() === clean) || 'Semua Acara'
}

export function parseCatalogFiltersFromSearch(search = '') {
  const params = new URLSearchParams(search)
  const hasParams = CATALOG_QUERY_KEYS.some((k) => params.has(k))
  if (!hasParams) {
    return { hasParams: false, filters: { ...DEFAULT_CATALOG_FILTERS } }
  }

  let activeTab = DEFAULT_CATALOG_FILTERS.activeTab
  let selectedCats = { ...DEFAULT_CATALOG_FILTERS.selectedCats }

  if (params.has('category')) {
    const matchedTab = normalizeCatalogTab(params.get('category'))
    activeTab = matchedTab
    if (matchedTab !== 'Semua Acara') {
      selectedCats = {
        Seminar: matchedTab === 'Seminar',
        Workshop: matchedTab === 'Workshop',
        Lomba: matchedTab === 'Lomba',
      }
    }
  } else if (params.has('cats')) {
    const rawCats = params
      .get('cats')
      .split(',')
      .map((s) => normalizeCatalogTab(s))
      .filter((s) => s !== 'Semua Acara')
    selectedCats = {
      Seminar: rawCats.includes('Seminar'),
      Workshop: rawCats.includes('Workshop'),
      Lomba: rawCats.includes('Lomba'),
    }
    activeTab = rawCats.length === 1 ? rawCats[0] : 'Semua Acara'
  }

  const rawMonth = params.get('month') || ''
  const monthFilter = VALID_MONTHS.includes(rawMonth)
    ? rawMonth
    : DEFAULT_CATALOG_FILTERS.monthFilter

  const rawSkpi = params.get('skpi')
  const skpiFilter = rawSkpi === 'all' || rawSkpi === 'skpi' ? rawSkpi : 'skpi'

  const onlyAvailable = params.has('available') ? params.get('available') !== '0' : true

  const rawSort = params.get('sort') || ''
  const sortBy = VALID_SORTS.includes(rawSort) ? rawSort : DEFAULT_CATALOG_FILTERS.sortBy

  const q = params.get('q') || ''

  return {
    hasParams: true,
    filters: {
      activeTab,
      sortBy,
      skpiFilter,
      selectedCats,
      monthFilter,
      onlyAvailable,
      q,
    },
  }
}

export function loadCatalogFilters() {
  try {
    const raw = window.sessionStorage.getItem(CATALOG_FILTER_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null

    const selectedCats = {
      Seminar: parsed.selectedCats?.Seminar !== false,
      Workshop: parsed.selectedCats?.Workshop !== false,
      Lomba: parsed.selectedCats?.Lomba !== false,
    }

    return {
      activeTab: VALID_CATEGORIES.includes(parsed.activeTab) ? parsed.activeTab : 'Semua Acara',
      sortBy: VALID_SORTS.includes(parsed.sortBy) ? parsed.sortBy : 'deadline',
      skpiFilter: parsed.skpiFilter === 'all' ? 'all' : 'skpi',
      selectedCats,
      monthFilter: VALID_MONTHS.includes(parsed.monthFilter)
        ? parsed.monthFilter
        : DEFAULT_CATALOG_FILTERS.monthFilter,
      onlyAvailable: parsed.onlyAvailable !== false,
      q: typeof parsed.q === 'string' ? parsed.q : '',
    }
  } catch {
    return null
  }
}

export function saveCatalogFilters(filters) {
  try {
    window.sessionStorage.setItem(CATALOG_FILTER_SESSION_KEY, JSON.stringify(filters))
  } catch {
    // Abaikan jika sessionStorage tidak tersedia
  }
}

export function clearCatalogFilters() {
  try {
    window.sessionStorage.removeItem(CATALOG_FILTER_SESSION_KEY)
  } catch {
    // Abaikan
  }
}

export function syncCatalogUrl(filters) {
  try {
    const url = new URL(window.location.href)
    CATALOG_QUERY_KEYS.forEach((k) => url.searchParams.delete(k))

    if (filters) {
      url.pathname = '/katalog'
      const checkedList = VALID_CATEGORIES.filter((cat) => filters.selectedCats?.[cat])

      if (filters.activeTab && filters.activeTab !== 'Semua Acara') {
        url.searchParams.set('category', filters.activeTab.toLowerCase())
      } else if (checkedList.length !== VALID_CATEGORIES.length) {
        url.searchParams.set('cats', checkedList.map((c) => c.toLowerCase()).join(','))
      }

      if (filters.monthFilter && filters.monthFilter !== DEFAULT_CATALOG_FILTERS.monthFilter) {
        url.searchParams.set('month', filters.monthFilter)
      }

      if (filters.skpiFilter && filters.skpiFilter !== DEFAULT_CATALOG_FILTERS.skpiFilter) {
        url.searchParams.set('skpi', filters.skpiFilter)
      }

      if (filters.onlyAvailable === false) {
        url.searchParams.set('available', '0')
      }

      if (filters.sortBy && filters.sortBy !== DEFAULT_CATALOG_FILTERS.sortBy) {
        url.searchParams.set('sort', filters.sortBy)
      }

      const trimmedQ = (filters.q || '').trim()
      if (trimmedQ) {
        url.searchParams.set('q', trimmedQ)
      }
    }

    const nextRelative = `${url.pathname}${url.search}${url.hash}`
    const currentRelative = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (nextRelative !== currentRelative) {
      window.history.replaceState(null, '', nextRelative)
    }
  } catch {
    // Abaikan jika history API dibatasi
  }
}

// ---------------------------------------------------------------------------
// Routing URL Bersih untuk Seluruh Halaman Portal Mahasiswa & Pengelola
// ---------------------------------------------------------------------------
const PAGE_PATHS = {
  login: '/',
  beranda: '/beranda',
  katalog: '/katalog',
  riwayat: '/riwayat',
  profil: '/profil',
  'pengelola-login': '/pengelola',
  'admin-dashboard': '/pengelola/dashboard',
  'admin-pengguna': '/pengelola/pengguna',
  'admin-monitoring': '/pengelola/monitoring',
  'org-kelola': '/pengelola/kelola',
  'org-peserta': '/pengelola/peserta',
  'org-scan': '/pengelola/scan',
}

export function getPathForPage(page, eventId) {
  if (page === 'detail') {
    return `/detail/${encodeURIComponent(eventId || 'evt-ai-2026')}`
  }
  if (page === 'pendaftaran') {
    return `/pendaftaran/${encodeURIComponent(eventId || 'evt-ai-2026')}`
  }
  return PAGE_PATHS[page] || '/'
}

export function parseRouteFromLocation(loc = window.location) {
  const rawPath = loc.pathname || '/'
  const pathname = rawPath.replace(/\/+$/, '') || '/'
  const lowerPath = pathname.toLowerCase()
  const lowerHash = (loc.hash || '').toLowerCase()

  if (lowerPath === '/pengelola/dashboard' || lowerPath === '/admin') {
    return { isPengelola: true, page: 'admin-dashboard', eventId: null }
  }
  if (lowerPath === '/pengelola/pengguna') {
    return { isPengelola: true, page: 'admin-pengguna', eventId: null }
  }
  if (lowerPath === '/pengelola/monitoring') {
    return { isPengelola: true, page: 'admin-monitoring', eventId: null }
  }
  if (lowerPath === '/pengelola/kelola') {
    return { isPengelola: true, page: 'org-kelola', eventId: null }
  }
  if (lowerPath === '/pengelola/peserta') {
    return { isPengelola: true, page: 'org-peserta', eventId: null }
  }
  if (lowerPath === '/pengelola/scan') {
    return { isPengelola: true, page: 'org-scan', eventId: null }
  }
  if (
    lowerPath.startsWith('/pengelola') ||
    lowerPath.startsWith('/admin') ||
    lowerHash.startsWith('#/pengelola') ||
    lowerHash.startsWith('#/admin')
  ) {
    return { isPengelola: true, page: 'pengelola-login', eventId: null }
  }

  if (lowerPath === '/beranda') {
    return { isPengelola: false, page: 'beranda', eventId: null }
  }
  if (lowerPath === '/katalog') {
    return { isPengelola: false, page: 'katalog', eventId: null }
  }
  if (lowerPath === '/riwayat') {
    return { isPengelola: false, page: 'riwayat', eventId: null }
  }
  if (lowerPath === '/profil') {
    return { isPengelola: false, page: 'profil', eventId: null }
  }
  if (lowerPath.startsWith('/detail/')) {
    const id = decodeURIComponent(pathname.slice('/detail/'.length))
    return { isPengelola: false, page: 'detail', eventId: id || 'evt-ai-2026' }
  }
  if (lowerPath === '/detail') {
    return { isPengelola: false, page: 'detail', eventId: null }
  }
  if (lowerPath.startsWith('/pendaftaran/')) {
    const id = decodeURIComponent(pathname.slice('/pendaftaran/'.length))
    return { isPengelola: false, page: 'pendaftaran', eventId: id || 'evt-ai-2026' }
  }
  if (lowerPath === '/pendaftaran') {
    return { isPengelola: false, page: 'pendaftaran', eventId: null }
  }
  if (lowerPath === '/login') {
    return { isPengelola: false, page: 'login', eventId: null }
  }

  if (lowerPath === '/' && parseCatalogFiltersFromSearch(loc.search || '').hasParams) {
    return { isPengelola: false, page: 'katalog', eventId: null }
  }

  return { isPengelola: false, page: null, eventId: null }
}
