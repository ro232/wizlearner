'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { authErrorMessage } from '../auth-errors';
import { safeNextPath } from '@/lib/safe-redirect';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import {
  Mail,
  Lock,
  Chrome,
  MailCheck,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { BRAND_WORDMARK } from '@/lib/brand';
import { LogoMark } from '@/components/layout/logo';
import { TermsCheckbox } from '@/components/account/terms-consent';

export default function LoginPage() {
  const router = useRouter();
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, signInWithMagicLink } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [useMagicLink, setUseMagicLink] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  // shown in the page, in place of the browser's blocking alert()
  const [notice, setNotice] = useState('');
  const [signUpSent, setSignUpSent] = useState(false);
  // „Am citit și accept Termenii…”: needed on every path that can create an account
  // (Google, the e-mail link, „Creează cont”); signing in with a password does not need it.
  const [termsAccepted, setTermsAccepted] = useState(false);
  const termsReason = useMagicLink
    ? 'Bifează căsuța ca să primești linkul.'
    : isSignUp
      ? 'Bifează căsuța ca să continui cu Google sau să creezi contul.'
      : 'Bifează căsuța ca să continui cu Google.';

  // Why this page opened: a sign-in link that did not work (auth/callback), or „Salvează” pressed without an account.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('error') === 'auth') setError('Linkul de autentificare nu mai e valabil sau a fost deja folosit. Intră din nou sau cere alt link.');
    if (params.get('reason') === 'save') setNotice('Intră în cont ca să salvezi. Ce ai lucrat rămâne în acest browser și te așteaptă când te întorci.');
  }, []);

  const handleGoogleSignIn = async () => {
    if (!termsAccepted) return;
    setIsLoading(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch {
      setError('Nu am putut intra cu Google. Încearcă din nou.');
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    setSignUpSent(false);

    if (!email || !password) {
      setError('Completează emailul și parola.');
      setIsLoading(false);
      return;
    }
    if (isSignUp && !termsAccepted) {
      setError(termsReason);
      setIsLoading(false);
      return;
    }
    if (isSignUp && password.length < 8) {
      setError('Alege o parolă de cel puțin 8 caractere.');
      setIsLoading(false);
      return;
    }

    try {
      const result = isSignUp
        ? await signUpWithEmail(email, password)
        : await signInWithEmail(email, password);

      if (result?.error) {
        setError(authErrorMessage(result.error, isSignUp ? 'signup' : 'signin'));
      } else if (isSignUp) {
        // For an address that already has an account the server answers "ok" with no identities.
        const identities = result?.data?.user?.identities;
        if (Array.isArray(identities) && identities.length === 0) {
          setError(authErrorMessage({ code: 'user_already_exists' }, 'signup'));
        } else if (result?.data?.session) {
          router.push(safeNextPath(new URLSearchParams(window.location.search).get('next')));
        } else {
          setNotice('');
          setSignUpSent(true);
        }
      } else {
        router.push(safeNextPath(new URLSearchParams(window.location.search).get('next')));
      }
    } catch (err) {
      setError(authErrorMessage(err, isSignUp ? 'signup' : 'signin'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    if (!termsAccepted) {
      setError(termsReason);
      setIsLoading(false);
      return;
    }
    if (!email) {
      setError('Scrie adresa de email.');
      setIsLoading(false);
      return;
    }

    try {
      const result = await signInWithMagicLink(email);
      if (result?.error) {
        setError(authErrorMessage(result.error, 'link'));
      } else {
        setMagicLinkSent(true);
      }
    } catch (err) {
      setError(authErrorMessage(err, 'link'));
    } finally {
      setIsLoading(false);
    }
  };

  if (magicLinkSent) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-white p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <h1 className="text-2xl font-semibold leading-none tracking-tight text-blue-600">Verifică emailul</h1>
            <CardDescription className="mt-2">
              Ți-am trimis un link de autentificare la{' '}
              <span className="font-semibold text-slate-900">{email}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-600">
              Apasă pe linkul din email ca să intri în cont. Dacă nu-l găsești, uită-te și în Spam.
            </p>
            <Button
              onClick={() => {
                setMagicLinkSent(false);
                setEmail('');
              }}
              variant="outline"
              className="w-full"
            >
              Folosește alt email
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-white p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2">
            <LogoMark size={34} />
            <h1 className="text-3xl font-bold tracking-[-0.02em] text-ink">
              {BRAND_WORDMARK}
            </h1>
          </div>
          <p className="text-slate-600">{isSignUp && !useMagicLink ? 'Creează-ți un cont' : 'Intră în contul tău'}</p>
        </div>

        {/* Main Card */}
        <Card className="overflow-hidden">
          
          <div className="relative">
            <CardHeader className="pb-3">
              <h2 className="text-xl font-semibold leading-none tracking-tight">{isSignUp && !useMagicLink ? 'Cont nou' : 'Autentificare'}</h2>
              <CardDescription>
                {useMagicLink
                  ? 'Primești pe email un link cu care intri direct.'
                  : 'Alege cum vrei să intri.'}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Error Message */}
              {notice && !error && !signUpSent && (
                <div role="status" className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-sm text-amber-900">
                  {notice}
                </div>
              )}
              {error && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                  {error}
                </div>
              )}
              {signUpSent && !error && (
                <div role="status" className="p-3 bg-green-50 border border-green-300 rounded-lg text-sm text-green-900 flex items-start gap-2">
                  <MailCheck className="w-5 h-5 shrink-0 mt-0.5" aria-hidden />
                  <span>
                    Ți-am trimis un email de confirmare la <b className="break-all">{email}</b>. Deschide linkul din el ca să-ți activezi contul; dacă nu-l găsești, uită-te și în Spam.
                  </span>
                </div>
              )}

              <TermsCheckbox checked={termsAccepted} onChange={setTermsAccepted} reason={termsReason} disabled={isLoading} />

              {/* Google Sign In - Primary */}
              {!useMagicLink && (
                <Button
                  onClick={handleGoogleSignIn}
                  disabled={isLoading || !termsAccepted}
                  aria-describedby={termsAccepted ? undefined : 'terms-reason'}
                  size="lg"
                  className="w-full h-12 gap-2 rounded-xl" data-btn="ink"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Chrome className="w-5 h-5" />
                  )}
                  {isLoading ? 'Se încarcă…' : 'Continuă cu Google'}
                </Button>
              )}

              {/* Divider */}
              {!useMagicLink && (
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-slate-200" />
                  <span className="text-xs text-slate-500 font-medium">SAU</span>
                  <div className="flex-1 h-px bg-slate-200" />
                </div>
              )}

              {/* Email/Password Form */}
              {!useMagicLink && (
                <form onSubmit={handleEmailAuth} className="space-y-3">
                  <div className="space-y-2">
                    <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" aria-hidden />
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        placeholder="nume@exemplu.ro"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition"
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">Parolă</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" aria-hidden />
                      <input
                        id="login-password"
                        type="password"
                        autoComplete={isSignUp ? 'new-password' : 'current-password'}
                        placeholder={isSignUp ? 'cel puțin 8 caractere' : '••••••••'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition"
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoading || (isSignUp && !termsAccepted)}
                    aria-describedby={isSignUp && !termsAccepted ? 'terms-reason' : undefined}
                    size="lg"
                    className="w-full h-10 gap-2 rounded-xl" data-btn="ink"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowRight className="w-4 h-4" />
                    )}
                    {isSignUp ? 'Creează cont' : 'Intră în cont'}
                  </Button>

                  <div className="text-center text-sm">
                    <span className="text-slate-600">
                      {isSignUp ? 'Ai deja cont? ' : 'Nu ai cont? '}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSignUp(!isSignUp);
                        setSignUpSent(false);
                        setError('');
                      }}
                      className="text-blue-600 hover:text-blue-700 font-semibold transition"
                    >
                      {isSignUp ? 'Intră în cont' : 'Creează unul'}
                    </button>
                  </div>
                </form>
              )}

              {/* Magic Link Form */}
              {useMagicLink && (
                <form onSubmit={handleMagicLink} className="space-y-3">
                  <div className="space-y-2">
                    <label htmlFor="link-email" className="block text-sm font-medium text-slate-700">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" aria-hidden />
                      <input
                        id="link-email"
                        type="email"
                        autoComplete="email"
                        placeholder="nume@exemplu.ro"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition"
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoading || !termsAccepted}
                    aria-describedby={termsAccepted ? undefined : 'terms-reason'}
                    size="lg"
                    className="w-full h-10 gap-2 rounded-xl" data-btn="ink"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Mail className="w-4 h-4" />
                    )}
                    Trimite linkul
                  </Button>
                </form>
              )}

              {/* Toggle Magic Link */}
              <button
                type="button"
                onClick={() => {
                  setUseMagicLink(!useMagicLink);
                  setError('');
                }}
                className="w-full text-center text-sm text-slate-600 hover:text-slate-900 transition font-medium py-2"
              >
                {useMagicLink ? 'Folosește email și parolă' : 'Primește un link pe email'}
              </button>
            </CardContent>

            {/* Footer */}
            <div className="border-t border-slate-200 px-6 py-4 bg-slate-50/50">
              <Button
                onClick={() => router.push(safeNextPath(new URLSearchParams(window.location.search).get('next')))}
                variant="ghost"
                className="w-full text-slate-700 hover:text-slate-900 hover:bg-slate-100"
              >
                <ArrowRight className="w-4 h-4 mr-2" />
                Continuă fără cont
              </Button>
            </div>
          </div>
        </Card>

        <p className="text-center text-xs text-slate-600">
          Conectare securizată.{' '}
          <Link href="/confidentialitate" className="underline font-semibold">Cum avem grijă de datele tale</Link>
        </p>
      </div>
    </main>
  );
}
