import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f0f4f8] via-white to-[#e8f0fe] flex items-center justify-center px-4">
      <div className="text-center max-w-md space-y-6">
        <div className="w-24 h-24 mx-auto rounded-3xl bg-gradient-to-br from-[#1F5C99] to-[#0f3d6e] flex items-center justify-center shadow-2xl">
          <span className="text-4xl font-black text-white">404</span>
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-gray-800">Page introuvable</h1>
          <p className="text-sm text-gray-500 leading-relaxed">
            Cette page n&apos;existe pas sur SunuBot. Retournez au chatbot ou consultez l&apos;aide.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#1F5C99] to-[#0f3d6e] text-white text-sm font-bold rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all">
            Retour au chatbot
          </Link>
          <Link href="/aide"
            className="inline-flex items-center gap-2 px-6 py-3 bg-white text-gray-700 text-sm font-semibold rounded-xl border border-gray-200 hover:border-[#1F5C99]/30 hover:shadow-md transition-all">
            Aide & FAQ
          </Link>
        </div>
        <p className="text-[10px] text-gray-300 pt-4">
          SunuBot v2.0 — Mémoire M2 IA — Université de Thiès
        </p>
      </div>
    </div>
  );
}
