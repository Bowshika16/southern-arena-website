import Image from "next/image";

/** The official Southern Arena eagle logo, shown unaltered on a white tile so it reads on dark backgrounds. */
export default function Logo({ size = 58, className = "" }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-white ${className}`} style={{ width: size * 1.25, height: size }}>
      <Image src="/images/logo.jpg" alt="Southern Arena Stadium logo" width={600} height={400} priority style={{ width: "auto", height: size - 8 }} />
    </span>
  );
}
