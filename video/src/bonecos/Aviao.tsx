import React from "react";
import { useCurrentFrame } from "remotion";

// Aviao generico de corredor duplo, visto de lado, nariz para a direita. Sem pintura de companhia.
export const Aviao: React.FC<{ largura?: number; noite?: boolean }> = ({ largura = 900, noite = true }) => {
  const frame = useCurrentFrame();
  const pisca = frame % 30 < 4;
  const corpo = noite ? "#C9D1DC" : "#EEF2F6";
  const sombra = noite ? "#8E99A8" : "#C3CBD6";
  return (
    <svg width={largura} height={largura * 0.3} viewBox="0 0 1000 300" style={{ overflow: "visible" }}>
      {/* deriva e estabilizador */}
      <path d="M128 124 L210 124 L170 22 L126 22 Z" fill={sombra} />
      <path d="M150 112 L120 112 L112 132 Z" fill={sombra} />
      {/* asa do lado de la (escura) */}
      <path d="M520 128 L610 128 L560 90 L520 90 Z" fill="#6E7886" />
      {/* fuselagem */}
      <path d="M150 116 L860 116 Q955 120 968 150 Q958 178 860 182 L220 182 Q160 180 118 140 Q106 120 150 116 Z" fill={corpo} />
      <path d="M220 168 L860 168 Q940 168 962 160 Q952 178 860 182 L220 182 Z" fill={sombra} opacity={0.8} />
      {/* janelas acesas */}
      {Array.from({ length: 27 }).map((_, i) => (
        <rect key={i} x={250 + i * 22} y={134} width={10} height={14} rx={4} fill={noite ? "#FFD98A" : "#2E3A4A"} opacity={noite ? 0.9 : 1} />
      ))}
      {/* cabine */}
      <path d="M902 132 L938 136 L948 148 L906 148 Z" fill="#1E2632" />
      {/* asa do lado de ca + motor */}
      <path d="M470 166 L610 166 L470 262 L414 262 Z" fill={corpo} />
      <path d="M470 166 L610 166 L590 180 L468 180 Z" fill={sombra} />
      <rect x={480} y={186} width={110} height={40} rx={18} fill="#AEB7C3" />
      <rect x={578} y={190} width={16} height={32} rx={6} fill="#3A4250" />
      {/* luzes */}
      <circle cx={420} cy={262} r={6} fill="#35E07A" opacity={pisca ? 1 : 0.3} />
      <circle cx={600} cy={112} r={6} fill="#FF3B30" opacity={pisca ? 1 : 0.25} />
      {pisca && <circle cx={600} cy={112} r={22} fill="#FF3B30" opacity={0.25} />}
    </svg>
  );
};
