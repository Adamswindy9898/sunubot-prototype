"use client";

interface LogoSenegalProps {
  size?: "sm" | "md" | "lg";
  variant?: "white" | "color";
  showMotto?: boolean;
}

export default function LogoSenegal({ size = "md", variant = "color", showMotto = true }: LogoSenegalProps) {
  const sizes = {
    sm: { flag: 24, text: "text-[9px]", motto: "text-[7px]", gap: "gap-1" },
    md: { flag: 32, text: "text-[11px]", motto: "text-[8px]", gap: "gap-1.5" },
    lg: { flag: 48, text: "text-sm", motto: "text-[10px]", gap: "gap-2" },
  };
  const s = sizes[size];

  const textColor = variant === "white" ? "text-white" : "text-gray-800";
  const mottoColor = variant === "white" ? "text-white/60" : "text-gray-500";

  return (
    <div className={`flex items-center ${s.gap}`}>
      {/* Drapeau sénégalais SVG */}
      <svg
        width={s.flag}
        height={Math.round(s.flag * 0.67)}
        viewBox="0 0 30 20"
        className="shrink-0 rounded-sm shadow-sm"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Vert */}
        <rect x="0" y="0" width="10" height="20" fill="#009A44" />
        {/* Jaune/Or */}
        <rect x="10" y="0" width="10" height="20" fill="#FCD116" />
        {/* Rouge */}
        <rect x="20" y="0" width="10" height="20" fill="#DC241F" />
        {/* Étoile verte au centre */}
        <polygon
          points="15,6.5 16.2,10.2 20,10.2 17,12.5 18.1,16.2 15,14 11.9,16.2 13,12.5 10,10.2 13.8,10.2"
          fill="#009A44"
        />
      </svg>

      {/* Texte officiel */}
      <div>
        <p className={`font-black leading-tight tracking-tight ${s.text} ${textColor}`} style={{ fontFamily: "serif" }}>
          République du Sénégal
        </p>
        {showMotto && (
          <p className={`leading-tight ${s.motto} ${mottoColor}`} style={{ fontFamily: "serif", fontStyle: "italic" }}>
            un Peuple, un But, une Foi
          </p>
        )}
      </div>
    </div>
  );
}
