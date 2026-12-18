import Image from "next/image";
import horizontal from "@/assets/images/brand/logo-horizontal.png";
import mark from "@/assets/images/brand/logo-mark.png";
import white from "@/assets/images/brand/logo-white.png";
import { cn } from "@/lib/cn";

/** Nama yang tertulis di logo. */
export const BRAND_NAME = "MM Beau Journey Tour & Travel";

const sources = { horizontal, mark, white };

interface Props {
  /** horizontal: lingkaran + tulisan (navbar). mark: lingkaran saja. white: logo penuh putih untuk latar gelap. */
  variant?: keyof typeof sources;
  className?: string;
  priority?: boolean;
}

/** Logo usaha. Atur tingginya lewat className (misalnya h-10), lebarnya mengikuti. */
export function Logo({ variant = "horizontal", className, priority }: Props) {
  return (
    <Image
      src={sources[variant]}
      alt={BRAND_NAME}
      priority={priority}
      className={cn("h-10 w-auto flex-none select-none", className)}
    />
  );
}
