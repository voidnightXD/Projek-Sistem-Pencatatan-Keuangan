"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const supabaseEnabled = isSupabaseConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setErrorMessage("Konfigurasi Supabase belum diatur di .env.local.");
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage("Email dan password wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        setErrorMessage(
          error.message === "Invalid login credentials"
            ? "Email atau password salah."
            : error.message,
        );
        return;
      }

      router.replace("/");
      router.refresh();
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Terjadi kesalahan saat login.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f2f2f3] px-4 py-10 text-neutral-900">
      <div className="w-full max-w-sm rounded-[3px] border border-neutral-200 bg-white p-6 shadow-xs sm:p-7">
        <div className="mb-6 flex flex-col items-start gap-3 border-b border-neutral-100 pb-5">
          <Image
            src="/dasaprint.png"
            alt="DasaPrint"
            width={84}
            height={30}
            preload
            style={{ height: "30px", width: "auto" }}
            className="h-[30px] w-auto select-none object-contain"
          />
          <div>
            <h1 className="text-base font-semibold text-neutral-900">
              Masuk Dashboard
            </h1>
            <p className="mt-0.5 text-xs text-neutral-500">
              Gunakan akun pribadi untuk mengakses pencatatan keuangan.
            </p>
          </div>
        </div>

        {!supabaseEnabled ? (
          <div className="mb-4 rounded-[3px] border border-[#ed1e2c]/30 bg-[#ed1e2c]/[0.04] px-3 py-2.5 text-xs text-[#ed1e2c]">
            Konfigurasi Supabase belum aktif. Isi{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
            terlebih dahulu.
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="mb-4 rounded-[3px] border border-[#ed1e2c]/30 bg-[#ed1e2c]/[0.05] px-3 py-2.5 text-xs font-medium text-[#ed1e2c]"
          >
            {errorMessage}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-medium text-neutral-700"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@email.com"
              disabled={!supabaseEnabled || submitting}
              className="w-full rounded-[3px] border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-[#ed1e2c] disabled:bg-neutral-50 disabled:text-neutral-400"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-medium text-neutral-700"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              disabled={!supabaseEnabled || submitting}
              className="w-full rounded-[3px] border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-[#ed1e2c] disabled:bg-neutral-50 disabled:text-neutral-400"
            />
          </div>

          <button
            type="submit"
            disabled={!supabaseEnabled || submitting}
            className="w-full rounded-[3px] bg-[#ed1e2c] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Memproses..." : "Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
}
