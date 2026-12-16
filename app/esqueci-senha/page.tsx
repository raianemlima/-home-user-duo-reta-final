"use client";

import { FormEvent, Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RECOVERY_FAILED_MESSAGE, RECOVERY_RATE_LIMIT_MESSAGE, RECOVERY_REASONS, RECOVERY_SENT_MESSAGE } from "@/lib/auth/messages";
import { createClient } from "@/lib/supabase/client";

function ForgotForm() {
  const params = useSearchParams(); const reason = RECOVERY_REASONS[params.get("motivo") ?? ""];
  const [email, setEmail] = useState(""); const [sent, setSent] = useState(false); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    // O link do e-mail volta por /auth/recuperar, que abre a sessão e leva à tela de nova senha.
    const { error: resetError } = await createClient().auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/auth/recuperar` }).catch(() => ({ error: { status: 0 } }));
    setBusy(false);
    if (resetError) { setError((resetError as { status?: number }).status === 429 ? RECOVERY_RATE_LIMIT_MESSAGE : RECOVERY_FAILED_MESSAGE); return; }
    setSent(true);
  }
  return <div className="auth-card">
    <span className="auth-logo" aria-hidden="true" /><p className="eyebrow">CURSOS DUO · RETA FINAL DPE-SP</p><h1>Esqueci minha senha</h1>
    {reason && !sent && <p className="auth-notice" role="status">{reason}</p>}
    {sent ? <p className="auth-sent" role="status">{RECOVERY_SENT_MESSAGE}</p> : <>
      <p className="muted">Digite o e-mail da sua matrícula. Enviamos um link para você criar uma nova senha.</p>
      <form onSubmit={submit} className="auth-form">
        <label>E-mail da sua matrícula<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" inputMode="email" required /></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="button primary full" type="submit" disabled={busy || !email.trim()}>{busy ? "Enviando…" : "Enviar link"}</button>
      </form></>}
    <p className="auth-footnote"><a href="/login">Voltar para o login</a></p>
  </div>;
}

export default function ForgotPasswordPage() {
  return <main className="auth-page"><Suspense fallback={null}><ForgotForm /></Suspense></main>;
}
