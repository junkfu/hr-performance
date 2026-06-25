'use client';

import { Target } from 'lucide-react';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { googleSignIn } from '@/app/actions/auth';

function LoginContent() {
  const params = useSearchParams();
  const error = params.get('error');
  const [loading, setLoading] = useState(false);

  const errorMsg = error
    ? error === 'AccessDenied'
      ? '此 Google 帳號無權限存取（請使用 @icryobank.com 的公司帳號，且須已被 HR 加入員工名單）。'
      : '登入失敗，請再試一次。'
    : null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-slate-50 to-sky-50 p-6">
      <div className="w-full max-w-md">
        <div className="card p-8 shadow-xl">
          <div className="mb-6 flex items-center justify-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Target size={22} />
            </div>
            <div>
              <div className="text-lg font-bold text-slate-800">愛生育績效評量</div>
              <div className="text-xs text-slate-500">BIOLOVE Performance System</div>
            </div>
          </div>

          <h1 className="mb-2 text-center text-xl font-semibold text-slate-800">登入</h1>
          <p className="mb-6 text-center text-sm text-slate-500">
            請使用 @icryobank.com 公司 Google 帳號
          </p>

          {errorMsg && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {errorMsg}
            </div>
          )}

          <form action={googleSignIn} onSubmit={() => setLoading(true)}>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
            >
              <GoogleIcon />
              {loading ? '導向 Google...' : '使用 Google 登入'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            首次登入需 HR 預先將你的 email 加入系統。
          </p>
        </div>

        <div className="mt-4 text-center text-xs text-slate-400">
          © 2026 BIOLOVE Biotechnology · v0.1
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}
