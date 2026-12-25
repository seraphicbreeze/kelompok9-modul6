import React, { useMemo, useState } from 'react'
import { SearchIcon, AlertCircleIcon } from '../../components/Icons'
import { uploadPosterAsync } from '../../services/eventService'

function validateProposalForm(form) {
  const errors = {}
  const title = form.title.trim()
  const scheduleLocation = form.scheduleLocation.trim()
  const quotaSkpi = form.quotaSkpi.trim()
  const waLink = form.waLink.trim()
  const driveLink = form.driveLink.trim()

  if (!title) {
    errors.title = 'Judul kegiatan wajib diisi.'
  } else if (title.length < 5) {
    errors.title = 'Judul kegiatan minimal 5 karakter.'
  }

  if (!scheduleLocation) {
    errors.scheduleLocation = 'Jadwal & lokasi pelaksanaan wajib diisi.'
  } else if (scheduleLocation.length < 5) {
    errors.scheduleLocation = 'Isi jadwal & lokasi dengan jelas (contoh: Sabtu, 5 Des 2026 • Gedung Q Lt. 3).'
  }

  if (!quotaSkpi) {
    errors.quotaSkpi = 'Kuota & usulan poin SKPI wajib diisi.'
  } else if (!/\d+/.test(quotaSkpi)) {
    errors.quotaSkpi = 'Cantumkan angka kuota/poin (contoh: 80 Kursi • 10 Poin SKPI).'
  }

  if (waLink && !/^https?:\/\//i.test(waLink)) {
    errors.waLink = 'Tautan WhatsApp harus diawali http:// atau https://'
  }

  if (driveLink && !/^https?:\/\//i.test(driveLink)) {
    errors.driveLink = 'Tautan Google Drive harus diawali http:// atau https://'
  }

  return errors
}

export default function OrgKelolaAcaraPage({
  events,
  checkedInCount,
  onSubmitNewEvent,
  onSaveDraft,
  onNavigate,
}) {
  const [search, setSearch] = useState('')
  const [statusTab, setStatusTab] = useState('Semua Acara')
  const [formNotice, setFormNotice] = useState('')
  const [touched, setTouched] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [posterFile, setPosterFile] = useState(null)
  const [posterPreview, setPosterPreview] = useState('')
  const [posterError, setPosterError] = useState('')
  const [form, setForm] = useState({
    title: '',
    scheduleLocation: '',
    quotaSkpi: '',
    waLink: '',
    driveLink: '',
  })

  const himaEvents = useMemo(
    () =>
      events.filter((ev) =>
        ev.organizer.toLowerCase().includes('hima teknik informatika')
      ),
    [events]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return himaEvents.filter((ev) => {
      if (statusTab !== 'Semua Acara' && ev.status !== statusTab) return false
      if (q && !`${ev.title} ${ev.location}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [himaEvents, statusTab, search])

  const activeCount = himaEvents.filter((e) => e.status === 'Dipublikasikan').length
  const pendingCount = himaEvents.filter((e) => e.status === 'Menunggu').length

  const fieldErrors = validateProposalForm(form)
  const isFormValid = Object.keys(fieldErrors).length === 0

  const markTouched = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  const handlePosterChange = (e) => {
    const file = e.target.files?.[0]
    setPosterError('')

    if (!file) {
      if (posterPreview) URL.revokeObjectURL(posterPreview)
      setPosterFile(null)
      setPosterPreview('')
      return
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowed.includes(file.type)) {
      setPosterError('Format poster harus JPG, PNG, atau WebP.')
      e.target.value = ''
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setPosterError('Ukuran file poster maksimal 2 MB.')
      e.target.value = ''
      return
    }

    if (posterPreview) URL.revokeObjectURL(posterPreview)
    setPosterFile(file)
    setPosterPreview(URL.createObjectURL(file))
  }

  const clearPoster = () => {
    if (posterPreview) URL.revokeObjectURL(posterPreview)
    setPosterFile(null)
    setPosterPreview('')
    setPosterError('')
    const input = document.getElementById('hima-poster')
    if (input) input.value = ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setTouched({
      title: true,
      scheduleLocation: true,
      quotaSkpi: true,
      waLink: true,
      driveLink: true,
    })
    if (!isFormValid || isSubmitting || posterError) return

    setIsSubmitting(true)
    try {
      let posterUrl = ''
      if (posterFile) {
        posterUrl = await uploadPosterAsync(posterFile)
      }

      const sanitized = {
        title: form.title.trim(),
        scheduleLocation: form.scheduleLocation.trim(),
        quotaSkpi: form.quotaSkpi.trim(),
        waLink: form.waLink.trim(),
        driveLink: form.driveLink.trim(),
        posterUrl,
      }
      await onSubmitNewEvent(sanitized)
      setFormNotice('Pengajuan acara dikirim ke antrean persetujuan Admin PKA.')
      setForm({
        title: '',
        scheduleLocation: '',
        quotaSkpi: '',
        waLink: '',
        driveLink: '',
      })
      clearPoster()
      setTouched({})
    } catch (err) {
      setPosterError(err?.message || 'Gagal mengunggah poster. Silakan coba lagi.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="container section-py">
      <div className="portal-subbar">
        <div className="breadcrumb">
          Panel Pengurus / <strong>Kelola Acara HIMA</strong>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="input-wrap subbar-search">
            <SearchIcon size={15} />
            <input
              type="text"
              aria-label="Cari acara milik HIMA Informatika"
              placeholder="Cari acara milik HIMA Informatika.."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="badge badge-amber">HIMA Teknik Informatika</span>
        </div>
      </div>

      <div className="page-header-row">
        <div>
          <h1 className="page-title">Kelola Acara HIMA Teknik Informatika</h1>
          <p className="page-subtitle">
            Buat dan pantau kegiatan milik organisasi Anda. Pengajuan baru otomatis masuk antrean verifikasi Admin PKA.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-outline" onClick={() => onNavigate('org-scan')}>
            Buka Scanner QR
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              document
                .getElementById('form-pengajuan-hima')
                ?.scrollIntoView({ behavior: 'smooth' })
            }
          >
            + Ajukan Acara Baru
          </button>
        </div>
      </div>

      <div className="kpi-grid-4">
        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Acara Organisasi Aktif</span>
            <span className="badge badge-green">Dipublikasikan</span>
          </div>
          <div className="kpi-value">{Math.max(2, activeCount)}</div>
          <div className="kpi-sub">Khusus HIMA Teknik Informatika</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Menunggu Persetujuan</span>
            <span className="badge badge-amber">Menunggu</span>
          </div>
          <div className="kpi-value">{pendingCount}</div>
          <div className="kpi-sub">Sedang ditinjau Admin PKA</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Pendaftar HIMA</span>
            <span className="badge badge-blue">Aktif</span>
          </div>
          <div className="kpi-value">132</div>
          <div className="kpi-sub">Okupansi rata-rata 82%</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Sudah Check-in QR</span>
            <span className="badge badge-green">Tercatat</span>
          </div>
          <div className="kpi-value">{checkedInCount}</div>
          <div className="kpi-sub">Terverifikasi 1x pemindaian</div>
        </div>
      </div>

      <div className="card table-card">
        <div className="table-card-header">
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Daftar Acara Organisasi Saya</h2>
            <p style={{ margin: 'var(--space-xs) 0 0', fontSize: 13.5, color: 'var(--color-text-secondary)' }}>
              Menampilkan kegiatan khusus HIMA Teknik Informatika.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
            {['Semua Acara', 'Dipublikasikan', 'Menunggu'].map((tab) => (
              <button
                key={tab}
                type="button"
                className={`pill-chip ${statusTab === tab ? 'active' : ''}`}
                onClick={() => setStatusTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Judul Acara</th>
                <th>Jadwal &amp; Lokasi</th>
                <th>Pendaftar / Kuota</th>
                <th>Poin SKPI</th>
                <th>Status Verifikasi</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-note-cell">
                    Belum ada acara yang cocok dengan pencarian atau status yang dipilih.
                  </td>
                </tr>
              )}
              {filtered.map((ev) => (
                <tr key={ev.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{ev.shortTitle || ev.title}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--color-text-muted)' }}>{ev.categoryLabel}</div>
                  </td>
                  <td>
                    <div>{ev.dateLabel}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--color-text-muted)' }}>{ev.location}</div>
                  </td>
                  <td>
                    <strong>{ev.quotaFilled}</strong> / {ev.quotaTotal} Peserta
                  </td>
                  <td>
                    <span className="badge badge-green">{ev.skpiPoints} Poin SKPI</span>
                  </td>
                  <td>
                    <span className={`badge ${ev.status === 'Dipublikasikan' ? 'badge-green' : 'badge-amber'}`}>
                      {ev.status === 'Dipublikasikan' ? 'Dipublikasikan' : 'Menunggu Persetujuan'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {ev.status === 'Dipublikasikan' ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => onNavigate('org-peserta')}
                          >
                            Peserta
                          </button>
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => onNavigate('org-scan')}
                          >
                            Scan QR
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setForm({
                              title: ev.title,
                              scheduleLocation: `${ev.dateLabel} • ${ev.location}`,
                              quotaSkpi: `${ev.quotaTotal} Kursi • ${ev.skpiPoints} Poin SKPI (${ev.skpiField})`,
                              waLink: ev.waLink || '',
                              driveLink: ev.driveLink || '',
                            })
                            setTouched({})
                          }}
                        >
                          Ubah Draft
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div id="form-pengajuan-hima" className="card" style={{ padding: 26 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 20,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Formulir Pengajuan Acara Baru</h2>
            <p style={{ margin: 'var(--space-xs) 0 0', fontSize: 13.5, color: 'var(--color-text-secondary)' }}>
              Setelah dikirim, status acara menjadi Menunggu Persetujuan hingga disetujui Admin PKA.
            </p>
          </div>
          <span className="badge badge-amber">Verifikasi Admin Wajib</span>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid-3">
            <div className="form-group">
              <label className="form-label" htmlFor="hima-title">Judul Kegiatan</label>
              <input
                id="hima-title"
                type="text"
                className={`text-input ${touched.title && fieldErrors.title ? 'input-has-error' : ''}`}
                placeholder="Contoh: Bootcamp React & UI/UX"
                value={form.title}
                onBlur={() => markTouched('title')}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              {touched.title && fieldErrors.title && (
                <p className="input-error-msg" role="alert">
                  <AlertCircleIcon size={15} /> {fieldErrors.title}
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="hima-schedule">Jadwal &amp; Lokasi</label>
              <input
                id="hima-schedule"
                type="text"
                className={`text-input ${touched.scheduleLocation && fieldErrors.scheduleLocation ? 'input-has-error' : ''}`}
                placeholder="Sabtu, 5 Des 2026 • Gedung Q Lt. 3"
                value={form.scheduleLocation}
                onBlur={() => markTouched('scheduleLocation')}
                onChange={(e) => setForm({ ...form, scheduleLocation: e.target.value })}
              />
              {touched.scheduleLocation && fieldErrors.scheduleLocation && (
                <p className="input-error-msg" role="alert">
                  <AlertCircleIcon size={15} /> {fieldErrors.scheduleLocation}
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="hima-quota">Kuota &amp; Usulan Poin SKPI</label>
              <input
                id="hima-quota"
                type="text"
                className={`text-input ${touched.quotaSkpi && fieldErrors.quotaSkpi ? 'input-has-error' : ''}`}
                placeholder="80 Kursi • 10 Poin SKPI (Penalaran)"
                value={form.quotaSkpi}
                onBlur={() => markTouched('quotaSkpi')}
                onChange={(e) => setForm({ ...form, quotaSkpi: e.target.value })}
              />
              {touched.quotaSkpi && fieldErrors.quotaSkpi && (
                <p className="input-error-msg" role="alert">
                  <AlertCircleIcon size={15} /> {fieldErrors.quotaSkpi}
                </p>
              )}
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="hima-wa">Link Grup WhatsApp (Opsional)</label>
              <input
                id="hima-wa"
                type="url"
                className={`text-input ${touched.waLink && fieldErrors.waLink ? 'input-has-error' : ''}`}
                placeholder="https://chat.whatsapp.com/..."
                value={form.waLink}
                onBlur={() => markTouched('waLink')}
                onChange={(e) => setForm({ ...form, waLink: e.target.value })}
              />
              {touched.waLink && fieldErrors.waLink && (
                <p className="input-error-msg" role="alert">
                  <AlertCircleIcon size={15} /> {fieldErrors.waLink}
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="hima-drive">Link Drive E-Sertifikat (Opsional)</label>
              <input
                id="hima-drive"
                type="url"
                className={`text-input ${touched.driveLink && fieldErrors.driveLink ? 'input-has-error' : ''}`}
                placeholder="https://drive.google.com/drive/folders/..."
                value={form.driveLink}
                onBlur={() => markTouched('driveLink')}
                onChange={(e) => setForm({ ...form, driveLink: e.target.value })}
              />
              {touched.driveLink && fieldErrors.driveLink && (
                <p className="input-error-msg" role="alert">
                  <AlertCircleIcon size={15} /> {fieldErrors.driveLink}
                </p>
              )}
            </div>
          </div>

          <div className="form-group" style={{ marginTop: 4 }}>
            <label className="form-label" htmlFor="hima-poster">
              Poster Acara (Opsional • JPG/PNG/WebP, maks. 2 MB)
            </label>
            <input
              id="hima-poster"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className={`text-input ${posterError ? 'input-has-error' : ''}`}
              onChange={handlePosterChange}
            />
            {posterError && (
              <p className="input-error-msg" role="alert">
                <AlertCircleIcon size={15} /> {posterError}
              </p>
            )}
            {posterPreview && (
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 12 }}>
                <img
                  src={posterPreview}
                  alt="Pratinjau poster acara"
                  style={{
                    width: 96,
                    height: 96,
                    objectFit: 'cover',
                    borderRadius: 10,
                    border: '1px solid var(--color-border, #e2e8f0)',
                  }}
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={clearPoster}
                >
                  Hapus Poster
                </button>
              </div>
            )}
          </div>

          <div
            style={{
              marginTop: 'var(--space-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <span style={{ fontSize: 12.5, color: 'var(--color-text-muted)' }}>
              {formNotice ? (
                <span className="inline-note">{formNotice}</span>
              ) : (
                'Seluruh kolom utama wajib terisi valid sebelum dikirim ke antrean Admin PKA.'
              )}
            </span>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline"
                disabled={isSubmitting}
                onClick={() => {
                  onSaveDraft(form)
                  setFormNotice('Draft acara tersimpan di perangkat.')
                }}
              >
                Simpan Draft
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!isFormValid || isSubmitting || Boolean(posterError)}
              >
                {isSubmitting && <span className="btn-spinner" aria-hidden="true" />}
                {isSubmitting ? 'Mengirim...' : 'Kirim untuk Persetujuan Admin'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}