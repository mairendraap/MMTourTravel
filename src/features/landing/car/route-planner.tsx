"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SmoothSwap } from "@/components/ui/smooth-swap";
import {
  CAR_LIMITS,
  JEEP_STOP,
  carDestinations,
  carVehicle,
  carVehicleNames,
  type CarDestinationId,
  type CarHire,
} from "@/content/car";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { formatDate, formatDayMonthShort } from "@/lib/date";
import { formatPeople } from "@/lib/format";
import { loc } from "@/lib/localized";
import { whatsappLink } from "@/lib/whatsapp";
import { useBookingStore } from "@/stores/booking-store";

const text = {
  title: loc("Sewa mobil + driver", "Hire a car + driver"),
  hire: loc("Jenis sewa", "Type of hire"),
  day: loc("Seharian", "Full day"),
  transfer: loc("Sekali antar", "One way"),
  whereDay: loc("Mau ke mana saja?", "Where would you like to go?"),
  whereTransfer: loc("Diantar ke mana?", "Where should we drop you?"),
  full: loc("Sudah 4 tujuan. Sisanya tulis di chat.", "That is 4 stops. Add more in the chat."),
  order: loc("Urutannya ikut urutan pilihan Anda.", "Stops follow the order you pick."),
  date: loc("Tanggal", "Date"),
  people: loc("Penumpang", "Passengers"),
  send: loc("Kirim rute, minta harga", "Send route, get a price"),
  note: loc("Harga kami balas di WhatsApp.", "We reply with the price on WhatsApp."),
  hello: loc(
    "Halo MM Tour Banyuwangi, saya mau sewa mobil dengan driver.",
    "Hello MM Tour Banyuwangi, I would like to hire a car with a driver.",
  ),
  to: loc("Tujuan", "Stops"),
  then: loc(", lalu ", ", then "),
  undecided: loc("belum tentu", "not decided yet"),
  pickup: loc("Dijemput di", "Pick-up at"),
  vehicle: loc("Kendaraan", "Vehicle"),
  jeepTag: loc("Jeep", "Jeep"),
  jeepWhy: loc("Karena ada Djawatan di rute.", "Because Djawatan is on the route."),
  pajeroWhy: loc("Pilih Djawatan kalau mau naik jeep.", "Pick Djawatan to ride a jeep."),
};

interface Props {
  hire: CarHire;
  stops: CarDestinationId[];
  onHireChange: (hire: CarHire) => void;
  onToggleStop: (id: CarDestinationId) => void;
  className?: string;
}

/** Kartu penyusun rute. Hasilnya dikirim ke WhatsApp untuk ditanyakan harganya. */
export function RoutePlanner({ hire, stops, onHireChange, onToggleStop, className }: Props) {
  const { lang, t } = useLang();
  const date = useBookingStore((state) => state.date);
  const setDate = useBookingStore((state) => state.setDate);
  const [people, setPeople] = useState(2);
  const [dateOpen, setDateOpen] = useState(false);

  const chooseDate = (iso: string) => {
    setDate(iso);
    setDateOpen(false);
  };

  const full = hire === "day" && stops.length >= CAR_LIMITS.stops;
  const vehicle = carVehicle(stops);
  const stopNames = stops.map((id) => t(carDestinations.find((place) => place.id === id)!.name));

  const message = [
    t(text.hello),
    `${t(text.hire)}: ${t(text[hire])}`,
    `${t(text.vehicle)}: ${t(carVehicleNames[vehicle])}`,
    `${t(text.to)}: ${stopNames.join(t(text.then)) || t(text.undecided)}`,
    `${t(text.date)}: ${date ? formatDate(date, lang) : ""}`,
    `${t(text.people)}: ${formatPeople(people, lang)}`,
    `${t(text.pickup)}: `,
  ].join("\n");

  return (
    <div className={cn("rounded-2xl bg-white p-5 md:p-7", className)}>
      <h3 className="mb-4 text-[28px]/[1.1] font-extrabold tracking-[-.035em] text-ocean">{t(text.title)}</h3>
      <SegmentedControl
        label={t(text.hire)}
        value={hire}
        onChange={onHireChange}
        options={[
          { value: "day", label: t(text.day) },
          { value: "transfer", label: t(text.transfer) },
        ]}
        className="flex bg-mist"
      />

      {/* Daftar tujuan bergantian dengan kalender, supaya tinggi kartu tidak banyak berubah. */}
      <div id="car-choices" className="mt-5">
        <SmoothSwap id={dateOpen ? "date" : "places"}>
          {(shown) =>
            shown === "date" ? (
              <DatePicker value={date} onChange={chooseDate} />
            ) : (
              <>
                <p className="mb-2.5 font-semibold">{t(hire === "day" ? text.whereDay : text.whereTransfer)}</p>
                <div className="flex flex-wrap gap-2">
                  {carDestinations.map(({ id, name }) => {
                    const order = stops.indexOf(id) + 1;
                    const selected = order > 0;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onToggleStop(id)}
                        aria-pressed={selected}
                        disabled={full && !selected}
                        className={cn(
                          "flex min-h-11 items-center rounded-full px-4 text-[15px] font-bold transition-[background-color,color,opacity,scale] duration-300 active:scale-95 disabled:opacity-45",
                          selected ? "bg-forest text-white" : "bg-mint text-forest not-disabled:hover:bg-leaf",
                        )}
                      >
                        <span
                          className={cn(
                            "overflow-hidden tabular-nums transition-[width,opacity] duration-300",
                            selected && hire === "day" ? "w-4.5 opacity-75" : "w-0 opacity-0",
                          )}
                        >
                          {order || ""}
                        </span>
                        {t(name)}
                        {id === JEEP_STOP && (
                          <span
                            className={cn(
                              "ml-2 rounded-full px-2 py-0.5 text-[11px]/none font-extrabold tracking-wide uppercase transition-colors duration-300",
                              selected ? "bg-sunrise text-ink" : "bg-white text-forest",
                            )}
                          >
                            {t(text.jeepTag)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <p className={cn("mt-2 text-sm text-slate", hire === "transfer" && "invisible")}>
                  {t(full ? text.full : text.order)}
                </p>
              </>
            )
          }
        </SmoothSwap>
      </div>

      {/* Kendaraan yang dipakai, ikut berubah bersama mobil di jalan. */}
      <div className="mt-4 flex items-center gap-3 rounded-xl bg-sand px-3.5 py-2.5" aria-live="polite">
        <span className="text-sm text-slate">{t(text.vehicle)}</span>
        <span key={vehicle} className="flex min-w-0 animate-swap-in flex-col">
          <strong className="font-display text-[17px]/[1.2] font-extrabold tracking-[-.02em] text-ink">
            {t(carVehicleNames[vehicle])}
          </strong>
          <span className="text-[13px]/[1.35] text-slate">{t(vehicle === "jeep" ? text.jeepWhy : text.pajeroWhy)}</span>
        </span>
      </div>

      <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,132px),1fr))] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <p id="car-date" className="mb-1.5 text-sm text-slate">
            {t(text.date)}
          </p>
          <button
            type="button"
            onClick={() => setDateOpen(!dateOpen)}
            aria-expanded={dateOpen}
            aria-controls="car-choices"
            aria-describedby="car-date"
            className="flex min-h-12 w-full items-center justify-between gap-2 rounded-full bg-mist px-4 text-left text-sm font-bold whitespace-nowrap text-ocean xs:px-4.5 xs:text-base transition-colors hover:bg-sky"
          >
            {date ? formatDayMonthShort(date, lang) : "…"}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={cn("size-4 flex-none transition-transform duration-400", dateOpen && "rotate-180")}
            >
              <path d="M5 9l7 7 7-7" />
            </svg>
          </button>
        </div>
        <div>
          <p className="mb-1.5 text-sm text-slate">{t(text.people)}</p>
          <QuantityStepper
            variant="soft"
            value={people}
            label={t(text.people)}
            onChange={(by) =>
              setPeople(Math.min(CAR_LIMITS.people.max, Math.max(CAR_LIMITS.people.min, people + by)))
            }
          />
        </div>
      </div>

      <ButtonLink href={whatsappLink(message)} variant="whatsapp" className="mt-5 min-h-14 w-full text-[17px]/none">
        {t(text.send)}
      </ButtonLink>
      <p className="mt-2.5 text-center text-sm text-slate">{t(text.note)}</p>
    </div>
  );
}
