import { site } from "@/content/site";

export const whatsappLink = (message?: string) => {
  const base = `https://wa.me/${site.whatsapp.number}`;
  // Spasi khusus dari format rupiah diganti spasi biasa supaya rapi di chat.
  return message
    ? `${base}?text=${encodeURIComponent(message.replace(/ /g, " "))}`
    : base;
};
