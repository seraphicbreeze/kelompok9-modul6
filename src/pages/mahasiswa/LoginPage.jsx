import React, { useState } from 'react'
import { UserIcon, LockIcon, EyeIcon, GoogleIcon, CloseIcon, AlertCircleIcon } from '../../components/Icons'

export default function LoginPage({ onLoginSuccess }) {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [isNbiFocused, setIsNbiFocused] = useState(false)
  const [touched, setTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [passError, setPassError] = useState('')
  const [submittingMode, setSubmittingMode] = useState('') // '' | 'credentials' | 'google'
  const [helpModal, setHelpModal] = useState(null) // 'forgot' | 'help' | null
  const [resetNbi, setResetNbi] = useState('')
  const [resetError, setResetError] = useState('')
  const [isResetting, setIsResetting] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  const trimmed = identifier.trim()
  const isDigitsOnly = /^\d+$/.test(trimmed)
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
  const isValidIdentifier = (isDigitsOnly && trimmed.length === 10) || isEmailValid

  let identifierError = ''
  if (trimmed.length === 0) {
    if (submitted) {
      identifierError = 'Masukkan NBI (10 digit) atau email mahasiswa Anda'
    }
  } else if (!isValidIdentifier && !isNbiFocused && (touched || submitted)) {
    identifierError = isDigitsOnly
      ? 'NBI harus terdiri dari 10 digit angka'
      : 'Masukkan NBI (10 digit) atau format email yang valid (contoh: nama@untag-sby.ac.id)'
  }

  const showIdentifierError = Boolean(identifierError)
  const isBusy = Boolean(submittingMode)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (isBusy) return
    setSubmitted(true)
    setTouched(true)
    setIsNbiFocused(false)
    if (!isValidIdentifier) return
    if (password.trim().length < 4) {
      setPassError('Masukkan kata sandi minimal 4 karakter.')
      return
    }
    setPassError('')
    setSubmittingMode('credentials')
    window.setTimeout(() => {
      setSubmittingMode('')
      onLoginSuccess(trimmed)
    }, 450)
  }

  const handleGoogleLogin = () => {
    if (isBusy) return
    setSubmittingMode('google')
    window.setTimeout(() => {
      setSubmittingMode('')
      onLoginSuccess('')
    }, 450)
  }

  const handleResetSubmit = (e) => {
    e.preventDefault()
    if (isResetting) return
    const cleanReset = resetNbi.trim()
    if (!cleanReset) {
      setResetError('Masukkan NBI (10 digit) atau email kampus Anda.')
      return
    }
    if (!/^\d{10}$/.test(cleanReset) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanReset)) {
      setResetError('Format tidak valid. Gunakan NBI 10 digit atau email kampus yang aktif.')
      return
    }
    setResetError('')
    setIsResetting(true)
    window.setTimeout(() => {
      setResetNbi(cleanReset)
      setIsResetting(false)
      setResetSent(true)
    }, 450)
  }

  return (
    <div className="auth-split">
      <section className="auth-brand-panel">
        <div className="auth-brand-content">
          <img
            src="/logo-untag-320.webp"
            alt="Logo Universitas 17 Agustus 1945 Surabaya"
            className="auth-logo"
            width="152"
            height="152"
            fetchpriority="high"
            decoding="async"
          />
          <p className="auth-brand-title">UNTAG EVENT HUB</p>
          <h1 className="auth-brand-tagline">PORTAL KEGIATAN &amp; NAVIGASI SKPI</h1>
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-card">
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Selamat Datang</h2>
          <p style={{ margin: '6px 0 var(--space-lg)', fontSize: 13.5, color: 'var(--color-text-secondary)' }}>
            Masuk menggunakan NBI untuk mendaftar kegiatan ber-SKPI.
          </p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="nbi-input">
                NBI / Email Mahasiswa
              </label>
              <div className={`input-wrap ${showIdentifierError ? 'has-error' : ''}`}>
                <span
                  style={{
                    color: showIdentifierError
                      ? 'var(--color-primary)'
                      : isNbiFocused
                      ? 'var(--color-focus)'
                      : 'var(--color-text-muted)',
                    display: 'flex',
                  }}
                >
                  <UserIcon size={18} />
                </span>
                <input
                  id="nbi-input"
                  type="text"
                  autoComplete="username"
                  aria-invalid={showIdentifierError}
                  aria-describedby={showIdentifierError ? 'nbi-error' : undefined}
                  disabled={isBusy}
                  placeholder="Masukkan NBI atau email"
                  value={identifier}
                  onFocus={() => setIsNbiFocused(true)}
                  onChange={(e) => {
                    setIdentifier(e.target.value)
                    if (submitted) setSubmitted(false)
                  }}
                  onBlur={() => {
                    setIsNbiFocused(false)
                    if (identifier.trim().length > 0) setTouched(true)
                  }}
                />
              </div>
              {showIdentifierError && (
                <p id="nbi-error" className="input-error-msg" role="alert">
                  <AlertCircleIcon size={15} /> {identifierError}
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="pass-input">
                Kata Sandi
              </label>
              <div className={`input-wrap ${passError ? 'has-error' : ''}`}>
                <span style={{ color: 'var(--color-text-muted)', display: 'flex' }}>
                  <LockIcon size={18} />
                </span>
                <input
                  id="pass-input"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  aria-invalid={Boolean(passError)}
                  aria-describedby={passError ? 'pass-error' : undefined}
                  disabled={isBusy}
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (passError) setPassError('')
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--color-text-muted)',
                    display: 'flex',
                    padding: 0,
                  }}
                  aria-label={showPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-pressed={showPass}
                >
                  <EyeIcon off={!showPass} size={18} />
                </button>
              </div>
              {passError && (
                <p id="pass-error" className="input-error-msg" role="alert">
                  <AlertCircleIcon size={15} /> {passError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block"
              disabled={showIdentifierError || isBusy}
              style={{ marginTop: 6, marginBottom: 12 }}
            >
              {submittingMode === 'credentials' && <span className="btn-spinner" aria-hidden="true" />}
              <span>{submittingMode === 'credentials' ? 'Mengirim...' : 'Masuk'}</span>
            </button>

            <button
              type="button"
              className="btn btn-outline btn-lg btn-block"
              disabled={isBusy}
              onClick={handleGoogleLogin}
            >
              {submittingMode === 'google' ? (
                <>
                  <span className="btn-spinner" aria-hidden="true" />
                  <span>Mengirim...</span>
                </>
              ) : (
                <>
                  <GoogleIcon size={18} />
                  <span>Masuk dengan Akun Google</span>
                </>
              )}
            </button>
          </form>

          <div
            style={{
              textAlign: 'center',
              marginTop: 18,
              fontSize: 13,
              color: 'var(--color-text-secondary)',
            }}
          >
            <button
              type="button"
              className="btn-ghost"
              style={{ color: 'var(--color-text-secondary)', fontWeight: 500, fontSize: 13 }}
              onClick={() => {
                setResetSent(false)
                setResetNbi('')
                setResetError('')
                setHelpModal('forgot')
              }}
            >
              Lupa kata sandi?
            </button>
            <span>·</span>
            <button
              type="button"
              className="btn-ghost"
              style={{ color: 'var(--color-text-secondary)', fontWeight: 500, fontSize: 13 }}
              onClick={() => setHelpModal('help')}
            >
              Butuh bantuan?
            </button>
          </div>
        </div>
      </section>

      {helpModal === 'forgot' && (
        <div className="modal-overlay" onClick={() => setHelpModal(null)} role="dialog" aria-modal="true" aria-labelledby="forgot-modal-title">
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setHelpModal(null)} aria-label="Tutup dialog">
              <CloseIcon size={18} />
            </button>
            <h2 id="forgot-modal-title" style={{ margin: '0 0 var(--space-sm)', fontSize: 20, fontWeight: 800 }}>Reset Kata Sandi Akun NBI</h2>
            <p style={{ margin: '0 0 18px', fontSize: 13.5, color: 'var(--color-text-secondary)' }}>
              Masukkan NBI atau email kampus Anda untuk menerima tautan pemulihan kata sandi.
            </p>
            {resetSent ? (
              <div style={{ background: 'var(--color-success-soft)', border: '1px solid var(--color-success-border)', borderRadius: 10, padding: 14, fontSize: 13.5, color: 'var(--color-success)', marginBottom: 18 }}>
                Tautan pemulihan telah dikirim ke email kampus terdaftar untuk <strong>{resetNbi}</strong>.
              </div>
            ) : (
              <form onSubmit={handleResetSubmit} noValidate>
                <div className="form-group">
                  <label className="form-label" htmlFor="reset-nbi-input">NBI atau Email Kampus</label>
                  <input
                    id="reset-nbi-input"
                    type="text"
                    className={`text-input ${resetError ? 'input-has-error' : ''}`}
                    disabled={isResetting}
                    placeholder="Contoh: 1462400170"
                    value={resetNbi}
                    onChange={(e) => {
                      setResetNbi(e.target.value)
                      if (resetError) setResetError('')
                    }}
                  />
                  {resetError && (
                    <p className="input-error-msg" role="alert">
                      <AlertCircleIcon size={15} /> {resetError}
                    </p>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={isResetting}
                    onClick={() => setHelpModal(null)}
                  >
                    Batal
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={isResetting}>
                    {isResetting && <span className="btn-spinner" aria-hidden="true" />}
                    <span>{isResetting ? 'Mengirim...' : 'Kirim Tautan Reset'}</span>
                  </button>
                </div>
              </form>
            )}
            {resetSent && (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-primary" onClick={() => setHelpModal(null)}>
                  Selesai
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {helpModal === 'help' && (
        <div className="modal-overlay" onClick={() => setHelpModal(null)} role="dialog" aria-modal="true" aria-labelledby="help-modal-title">
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setHelpModal(null)} aria-label="Tutup dialog">
              <CloseIcon size={18} />
            </button>
            <h2 id="help-modal-title" style={{ margin: '0 0 var(--space-sm)', fontSize: 20, fontWeight: 800 }}>Pusat Bantuan UNTAG Event Hub</h2>
            <p style={{ margin: '0 0 var(--space-md)', fontSize: 13.5, color: 'var(--color-text-secondary)' }}>
              Panduan singkat akses akun mahasiswa dan verifikasi kegiatan SKPI.
            </p>
            <div style={{ marginBottom: 18 }}>
              <div className="info-kv-row">
                <span style={{ color: 'var(--color-text-muted)' }}>Format Login</span>
                <strong>NBI 10 digit / email @untag-sby.ac.id</strong>
              </div>
              <div className="info-kv-row">
                <span style={{ color: 'var(--color-text-muted)' }}>Layanan PKA</span>
                <strong>Gedung A Lt. 1, UNTAG Surabaya</strong>
              </div>
              <div className="info-kv-row">
                <span style={{ color: 'var(--color-text-muted)' }}>Email Bantuan</span>
                <strong>helpdesk@untag-sby.ac.id</strong>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary" onClick={() => setHelpModal(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
