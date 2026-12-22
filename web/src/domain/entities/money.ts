export const CURRENCIES = ["MYR", "USD", "SGD", "IDR", "SATS"] as const;
export type Currency = (typeof CURRENCIES)[number];

export interface Money {
  amount: number;
  currency: Currency;
}

export interface Rewards {
  xp: number;
  rep: number;
  /** optional real-world reward, paid directly between people */
  money?: Money;
  /** optional free-text reward, e.g. "Lunch + drinks" */
  item?: string;
}
