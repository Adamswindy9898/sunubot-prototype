"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("SunuBot error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f0f4f8] via-white to-[#e8f0fe] flex items-center justify-center px-4">
      <div className="text-center max-w-md space-y-6">
        {/* Icône */}
        <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center shadow-2xl">
          <span className="text-4xl">⚠️</span>
        </div>

        {/* Message */}
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-gray-800">Une erreur est survenue</h1>
          <p className="text-sm text-gray-500 leading-relaxed">
            SunuBot a rencontré un problème technique. Vos données sont en sécurité.
          </p>
          {error?.message && (
            <p className="text-xs font-mono text-gray-400 bg-gray-100 px-3 py-2 rounded-lg">
              {error.message.substring(0, 100)}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#1F5C99] to-[#0f3d6e] text-white text-sm font-black rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
          >
            🔄 Réessayer
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-white text-gray-700 text-sm font-semibold rounded-xl border border-gray-200 hover:border-[#1F5C99]/30 hover:shadow-md transition-all"
          >
            🏠 Retour à l&apos;accueil
          </Link>
        </div>

        <p className="text-[10px] text-gray-300">
          SunuBot v2.0 — Mémoire M2 IA — Université de Thiès
        </p>
      </div>
    </div>
  );
}
