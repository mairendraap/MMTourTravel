import Image from "next/image";
import { getGearImage } from "@/lib/gear";
import { cn } from "@/lib/cn";
import type { GearId } from "@/types";

interface Props {
  id: GearId;
  name: string;
  sizes: string;
  className?: string;
  /** Kelas untuk pengganti gambar, untuk alat yang belum punya gambar */
  fallbackClassName?: string;
}

/** Gambar kecil alat. Alat baru dari katalog yang belum punya gambar diganti huruf depannya. */
export function GearThumb({ id, name, sizes, className, fallbackClassName }: Props) {
  const image = getGearImage(id);
  if (image)
    return (
      <Image
        src={image}
        alt=""
        sizes={sizes}
        // Foto dari admin tidak punya ukuran bawaan. Ukuran tampilnya tetap dari className.
        {...(typeof image === "string" && { width: 400, height: 400 })}
        className={className}
      />
    );

  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid place-items-center font-display font-extrabold tracking-[-.04em] text-forest uppercase",
        fallbackClassName,
      )}
    >
      {name.trim().charAt(0)}
    </span>
  );
}
