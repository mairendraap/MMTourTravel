import { getContent } from "@/lib/content/site-content";

export const whatsappLink = (message?: string, target: "gear" | "trip" = "gear") => {
  const contact = getContent().contact;
  const number = target === "trip" ? contact.whatsappTrip.number : contact.whatsapp.number;
  const base = `https://wa.me/${number}`;
  // Spasi khusus dari format rupiah diganti spasi biasa supaya rapi di chat.
  return message
    ? `${base}?text=${encodeURIComponent(message.replace(/ /g, " "))}`
    : base;
};
