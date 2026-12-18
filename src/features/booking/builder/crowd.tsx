import { cn } from "@/lib/cn";

const outfits = [
  { clothes: "#0b4f6c", bag: "#f29a2e", skin: "#c98b62" },
  { clothes: "#1f5c42", bag: "#ffe3b0", skin: "#8a5a3c" },
  { clothes: "#f29a2e", bag: "#0b4f6c", skin: "#b97a50" },
  { clothes: "#1aa6b7", bag: "#1f5c42", skin: "#d9a27a" },
  { clothes: "#b3261e", bag: "#bfe3e8", skin: "#9c6845" },
];

/** Barisan pendaki kecil, satu untuk tiap peserta. */
export function Crowd({ count }: { count: number }) {
  return (
    <div aria-hidden="true" className="mt-4.5 flex min-h-24 w-full max-w-115 flex-wrap items-end">
      {Array.from({ length: count }, (_, index) => {
        const { clothes, bag, skin } = outfits[index % outfits.length];
        return (
          <svg
            key={index}
            viewBox="0 0 48 100"
            className={cn("w-auto origin-bottom animate-pop", count > 11 ? "-mr-[3px] h-13.5" : "-mr-[5px] h-23")}
          >
            <path d="M8 30h11v36H8a6 6 0 0 1-6-6V38a8 8 0 0 1 6-8z" fill={bag} />
            <circle cx="26" cy="12" r="10" fill={skin} />
            <path d="M16 11a10 10 0 0 1 20 0h5v3H16z" fill={bag} />
            <path d="M12 42c0-11 5-17 14-17s14 6 14 17v22h-5v36h-8V70h-2v30h-8V64h-5z" fill={clothes} />
          </svg>
        );
      })}
    </div>
  );
}
