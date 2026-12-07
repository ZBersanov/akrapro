import { services } from "./content";

export type ServiceEntry = {
  name: string;
  price: string;
  group: string;
  groupIndex: string;
};

/** Услуги, которые не входят в прайс-группы, но доступны в заявке. */
export const extraServices: ServiceEntry[] = [
  {
    name: "Обучение в школе",
    price: "по запросу",
    group: "Дополнительно",
    groupIndex: "extra",
  },
  {
    name: "Другое / консультация",
    price: "обсудим",
    group: "Дополнительно",
    groupIndex: "extra",
  },
];

export const serviceEntries: ServiceEntry[] = [
  ...services.flatMap((group) =>
    group.items.map((item) => ({
      name: item.name,
      price: item.price,
      group: group.title,
      groupIndex: group.index,
    }))
  ),
  ...extraServices,
];

export const allServiceNames = new Set(serviceEntries.map((item) => item.name));

export function serviceByName(name: string): ServiceEntry | undefined {
  return serviceEntries.find((item) => item.name === name);
}

export function sanitizeServiceNames(list: string[]): string[] {
  const seen = new Set<string>();
  return list.filter((name) => {
    if (!allServiceNames.has(name) || seen.has(name)) return false;
    seen.add(name);
    return true;
  });
}
