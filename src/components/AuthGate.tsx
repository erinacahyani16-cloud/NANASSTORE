import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import {
  fetchAuthStatus,
  loginAdminAccount,
  setupAdminAccount,
  type AuthSession,
} from '../lib/api';

interface AuthGateProps {
  onAuthenticated: (session: AuthSession) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onAuthenticated }) => {
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [isConfigured, setIsConfigured] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchAuthStatus()
      .then((res) => {
        if (active) {
          setIsConfigured(res.configured);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Gagal terhubung ke server.'
          );
        }
      })
      .finally(() => {
        if (active) setCheckingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (!password || password.length < 6) {
      setError('Password minimal 6 karakter.');
      return;
    }

    if (!isConfigured && password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      const session = isConfigured
        ? await loginAdminAccount(trimmedEmail, password)
        : await setupAdminAccount(trimmedEmail, password);
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke sistem.');
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingStatus) {
    return (
      <div className="min-h-screen bg-[#FFFBF7] flex items-center justify-center text-[#755F6D]">
        <Loader2 className="w-6 h-6 animate-spin text-[#7A284A]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFBF7] text-[#352630] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-[#EFE1E7] rounded-3xl p-7 sm:p-8 shadow-[0_16px_44px_-16px_rgba(122,40,74,0.14)] space-y-6">
        <div className="text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#F8DDE8] flex items-center justify-center text-[#7A284A]">
            <Sparkles className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-[#7A284A] tracking-tight">
              Nana&apos;s FH Database
            </h1>
            <p className="text-sm text-[#755F6D] leading-relaxed">
              {isConfigured
                ? 'Masuk dengan email dan password pemilik yang terdaftar untuk mengakses database pribadi.'
                : 'Pengaturan awal: daftarkan satu email dan password pemilik yang diizinkan untuk mengunci akses database ini.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold text-[#755F6D]"
            >
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#755F6D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 focus:border-[#7A284A]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-[#755F6D]"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#755F6D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={isConfigured ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 focus:border-[#7A284A]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#755F6D] hover:text-[#352630] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {!isConfigured && (
            <div className="space-y-1.5">
              <label
                htmlFor="login-confirm-password"
                className="block text-xs font-semibold text-[#755F6D]"
              >
                Konfirmasi Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#755F6D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none focus:ring-2 focus:ring-[#7A284A]/20 focus:border-[#7A284A]"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-[#F8DDE8] border border-[#ECA9C4] text-xs font-medium text-[#7A284A]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] disabled:opacity-60 rounded-2xl shadow-xs transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {isConfigured ? 'Memverifikasi...' : 'Menyimpan Akses...'}
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                {isConfigured ? 'Masuk' : 'Simpan & Masuk'}
              </>
            )}
          </button>
        </form>

        <p className="text-xs text-center text-[#9D8795]">
          Hanya satu akun pemilik yang diizinkan mengakses database ini.
        </p>
      </div>
    </div>
  );
};
