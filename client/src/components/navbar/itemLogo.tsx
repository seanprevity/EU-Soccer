import Image from "next/image";

// A team or league logo on a light gray circle, so dark logos stay visible in dark mode
export default function ItemLogo({ src }: { src: string }) {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-logo-circle">
      <span className="relative size-4.5">
        <Image src={src} alt="" fill sizes="18px" className="object-contain" />
      </span>
    </span>
  );
}
