import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f0f4f8] via-white to-[#e8f0fe] flex items-center justify-center px-4">
      <div className="text-center max-w-md space-y-6">
        {/* Logo officiel */}
        <div className="flex justify-center mb-2">
          <div className="bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 inline-flex items-center gap-2">
            <svg width="28" height="19" viewBox="0 0 30 20" className="rounded-sm shadow-sm" xmlns="http://www.w3.org/2000/svg">
              <rect x="0" y="0" width="10" height="20" fill="#009A44" />
              <rect x="10" y="0" width="10" height="20" fill="#FCD116" />
              <rect x="20" y="0" width="10" height="20" fill="#DC241F" />
              <polygon points="15,6.5 16.2,10.2 20,10.2 17,12.5 18.1,16.2 15,14 11.9,16.2 13,12.5 10,10.2 13.8,10.2" fill="#009A44" />
            </svg>
            <div>
              <p className="text-gray-700 font-black text-[9px]" style={{ fontFamily: "Georgia, serif" }}>République du Sénégal</p>
              <p className="text-gray-400 text-[7px] italic" style={{ fontFamily: "Georgia, serif" }}>un Peuple, un But, une Foi</p>
            </div>
          </div>
        </div>
        <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-[#1F5C99] to-[#0f3d6e] flex items-center justify-center shadow-2xl">
          <span className="text-3xl font-black text-white">404</span>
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
