import { site } from "./content";

export type DeliveryMethod = "pickup" | "delivery";

export type OrderLine = {
  title: string;
  qty: number;
  price: number;
};

const priceFormatter = new Intl.NumberFormat("ru-RU");

export function formatPrice(value: number): string {
  return `${priceFormatter.format(Math.max(0, Math.round(value)))} ₽`;
}

export function deliveryLabel(method: DeliveryMethod): string {
  return method === "delivery" ? "Доставка по Грозному" : "Самовывоз из студии";
}

export function buildOrderMessage({
  name,
  phone,
  delivery,
  address,
  comment,
  lines,
  total,
}: {
  name: string;
  phone: string;
  delivery: DeliveryMethod;
  address: string;
  comment: string;
  lines: OrderLine[];
  total: number;
}): string {
  const pickupLine =
    delivery === "pickup" ? `Получение: Самовывоз — ${site.address}` : `Получение: ${deliveryLabel(delivery)}`;

  return [
    "Здравствуйте! Хочу оформить заказ в Akrapro.",
    `Имя: ${name}`,
    `Телефон: ${phone}`,
    pickupLine,
    delivery === "delivery" && address ? `Адрес доставки: ${address}` : "",
    "Заказ:",
    ...lines.map(
      (line) =>
        `• ${line.title} — ${line.qty} шт × ${formatPrice(line.price)} = ${formatPrice(line.price * line.qty)}`
    ),
    `Итого: ${formatPrice(total)}`,
    comment ? `Комментарий: ${comment}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
