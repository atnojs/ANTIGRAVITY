import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const { signIn, signUp, mode } = useAuth();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (tab === 'login') {
        await signIn(email, password);
        onSuccess('Sesión iniciada correctamente.');
        onClose();
      } else {
        const res = await signUp(email, password, displayName);
        if (res.needsConfirmation) {
          onSuccess('Cuenta creada. Revisa tu correo para confirmar tu registro.');
        } else {
          onSuccess('Cuenta creada e iniciada.');
        }
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la operación.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
      <div className="modal-panel modal-panel--narrow">
        <div className="modal-head">
          <h2 id="auth-modal-title">
            {tab === 'login' ? 'Iniciar sesión' : 'Crear cuenta gratuita'}
          </h2>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={onClose}
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            className={`segmented-btn ${tab === 'login' ? 'segmented-btn--active' : ''}`}
            onClick={() => {
              setTab('login');
              setError(null);
            }}
          >
            Ya tengo cuenta
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            className={`segmented-btn ${tab === 'register' ? 'segmented-btn--active' : ''}`}
            onClick={() => {
              setTab('register');
              setError(null);
            }}
          >
            Registrarme
          </button>
        </div>

        <form onSubmit={handleSubmit} className="col-gap">
          {tab === 'register' && (
            <div className="field">
              <label htmlFor="auth-name" className="field-label">
                Nombre o alias
              </label>
              <input
                id="auth-name"
                type="text"
                className="input"
                placeholder="Ej. Laura"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email" className="field-label">
              Correo electrónico
            </label>
            <input
              id="auth-email"
              type="email"
              required
              className="input"
              placeholder="tu@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password" className="field-label">
              Contraseña (mínimo 6 caracteres)
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              className="input"
              placeholder="••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}

          <p className="helper-text">
            {mode === 'supabase'
              ? 'Conectado a tu base de datos Supabase en la nube.'
              : 'Modo local activo: tus cuentas y partidas se guardan en este navegador hasta conectar Supabase.'}
          </p>

          <div className="modal-foot">
            <button type="button" className="btn" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting
                ? 'Procesando...'
                : tab === 'login'
                  ? 'Entrar'
                  : 'Crear cuenta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
