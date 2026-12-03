/** wa.me link that opens WhatsApp with a ready-made message to this Ugandan number. */
export function waLink(phone: string, text: string) {
  const n = phone.replace(/\D/g, "").replace(/^0/, "256");
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
