import Link from "next/link";
import Image from "next/image";

export default function PageHero({ crumb, title, accent, text, image = "/images/stadium-night.jpg" }) {
  return (
    <section className="relative overflow-hidden bg-navy text-white">
      <Image src={image} alt="" fill sizes="100vw" className="object-cover" priority />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,27,50,0.96)_0%,rgba(7,27,50,0.88)_50%,rgba(7,27,50,0.4)_100%)]" />
      <div className="wrap relative flex flex-col gap-3 py-14 md:py-16">
        <div className="text-[12px] text-mist"><Link href="/" className="hover:text-white">Home</Link> / {crumb}</div>
        <h1 className="rise display max-w-[680px] text-[clamp(33px,4.84vw,53px)]">{title} <span className="text-eagle">{accent}</span></h1>
        <p className="rise max-w-[580px] text-[17px] leading-normal text-white/90" style={{ "--d": "80ms" }}>{text}</p>
      </div>
    </section>
  );
}

