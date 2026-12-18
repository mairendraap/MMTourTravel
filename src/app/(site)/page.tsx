import { PageTransition } from "@/components/layout/page-transition";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteNav } from "@/components/layout/site-nav";
import { CarSection } from "@/features/landing/car/car-section";
import { FaqSection } from "@/features/landing/faq-section";
import { GearSection } from "@/features/landing/gear/gear-section";
import { Hero } from "@/features/landing/hero/hero";
import { PackageSection } from "@/features/landing/packages/package-section";
import { QuickBooking } from "@/features/landing/quick-booking/quick-booking";
import { ReviewSection } from "@/features/landing/reviews/review-section";

export default function HomePage() {
  return (
    <PageTransition>
      <SiteNav />
      <Hero />
      <main>
        <PackageSection />
        <GearSection />
        <ReviewSection />
        <CarSection />
        <QuickBooking />
        <FaqSection />
      </main>
      <SiteFooter />
    </PageTransition>
  );
}
