/** Woven triangle pattern used behind the home hero and the footer. Give each use its own `id`. */
export default function Weave({ id, color = "#3FD17A", rotate = -8, className = "" }) {
  return (
    <svg aria-hidden="true" className={className}>
      <defs>
        <pattern id={id} width="132" height="132" patternUnits="userSpaceOnUse" patternTransform={`rotate(${rotate})`}>
          <g fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="miter">
            {[0, 11, 22, 33, 44, 55].map((k) => <path key={`a${k}`} d={`M${k} ${k}H${132 - k}L${k} ${132 - k}Z`} />)}
            {[8, 19, 30, 41, 52].map((k) => <path key={`b${k}`} d={`M${132 - k} ${132 - k}H${k + 6}L${132 - k} ${k + 6}Z`} />)}
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
