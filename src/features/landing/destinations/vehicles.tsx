import Image from "next/image";
import boat from "@/assets/images/sections/boat-tabuhan.webp";
import hiace from "@/assets/images/sections/car-hiace.png";
import innova from "@/assets/images/sections/car-innova.png";
import jeep from "@/assets/images/sections/car-jeep.webp";
import type { VehicleType } from "@/content/destinations";

/** Menampilkan gambar kendaraan/kapal sesuai destinasi aktif. */
export function VehicleSprite({ vehicle }: { vehicle: VehicleType }) {
  const src =
    vehicle === "boat"
      ? boat
      : vehicle === "hiace"
        ? hiace
        : vehicle === "innova"
          ? innova
          : jeep;

  return (
    <Image
      src={src}
      alt=""
      sizes="(max-width: 860px) 260px, 430px"
      className="h-auto w-full"
    />
  );
}
