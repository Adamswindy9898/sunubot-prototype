export default function Loading() {
  return (
    <div className="flex flex-col h-screen bg-[#f0f7f4]">
      {/* Header skeleton */}
      <div className="bg-gradient-to-r from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e] px-5 py-3.5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-white/20 animate-pulse" />
        <div className="flex-1">
          <div className="h-4 w-24 bg-white/20 rounded animate-pulse" />
          <div className="h-3 w-40 bg-white/10 rounded mt-1.5 animate-pulse" />
        </div>
        <div className="flex gap-2">
          <div className="h-8 w-16 bg-white/10 rounded-lg animate-pulse" />
          <div className="h-8 w-16 bg-white/10 rounded-lg animate-pulse" />
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar skeleton */}
        <div className="w-[260px] bg-gradient-to-b from-white to-slate-50/50 border-r border-gray-200/80 hidden md:flex flex-col p-3 space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#1F5C99] to-[#0f3d6e] animate-pulse" />
            <div className="h-3 w-20 bg-gray-200 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-gray-100">
                <div className="w-2 h-2 rounded-full bg-gray-200 animate-pulse" />
                <div className="h-3 flex-1 bg-gray-100 rounded animate-pulse" />
              </div>
            ))}
          </div>
          <div className="h-px bg-gray-100 my-2" />
          <div className="h-3 w-24 bg-gray-200 rounded animate-pulse" />
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-10 bg-gray-50 rounded-xl border border-gray-100 animate-pulse" />
          ))}
        </div>

        {/* Chat skeleton */}
        <div className="flex-1 flex flex-col bg-gradient-to-b from-slate-50 via-blue-50/20 to-slate-50">
          <div className="flex-1 p-6 flex items-center justify-center">
            <div className="text-center space-y-4">
              <div className="relative w-16 h-16 mx-auto">
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#1F5C99] to-[#0f3d6e] animate-pulse" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-black text-white">SB</span>
                </div>
              </div>
              <p className="text-sm text-gray-400 font-medium">Chargement...</p>
              <div className="flex items-center justify-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#1F5C99] animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 rounded-full bg-[#1F5C99] animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 rounded-full bg-[#1F5C99] animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
          <div className="px-4 py-3 bg-white/60 backdrop-blur-xl border-t border-gray-100 flex gap-2">
            <div className="flex-1 h-12 bg-gray-100 rounded-2xl animate-pulse" />
            <div className="w-12 h-12 bg-gray-200 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
