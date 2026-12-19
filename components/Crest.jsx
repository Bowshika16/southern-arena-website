/** Placeholder team badge: team colour and short name. Official club logos replace this via teams.logo_url. */
export default function Crest({ team, size = 44, ring = "#071B32" }) {
  return (
    <svg aria-hidden="true" width={size} height={Math.round((size * 50) / 44)} viewBox="0 0 44 50" className="shrink-0">
      <path d="M22 2l18 6v17c0 12-8 19-18 23C12 44 4 37 4 25V8z" fill={team.color} stroke={ring} strokeWidth="2" />
      <path d="M22 6l14 4.7v14.3c0 9.500-6 15-14 18.500z" fill="#FFFFFF" opacity="0.14" />
      <text x="22" y="30" textAnchor="middle" fontSize={team.short.length > 2 ? 12 : 14} fontWeight="700" fill="#FFFFFF" fontFamily="var(--font-outfit), sans-serif">{team.short}</text>
    </svg>
  );
}
