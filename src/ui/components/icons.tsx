import {
  ArrowLeftRight, Baby, Banknote, BookOpen, BriefcaseBusiness, Car, Coffee, Coins, CreditCard, Droplets, Dumbbell, Gift, HeartPulse, House, Music,
  PawPrint, PiggyBank, Plane, Repeat, Shield, Shirt, ShoppingBag, ShoppingBasket, Smartphone, Tag, Ticket, TramFront, TrendingUp, Utensils, Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { AccountKind } from '../../core/types';

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  basket: ShoppingBasket, food: Utensils, bag: ShoppingBag, train: TramFront, ticket: Ticket, drop: Droplets, health: HeartPulse, gift: Gift,
  plane: Plane, home: House, repeat: Repeat, shield: Shield, work: BriefcaseBusiness, coins: Coins, tag: Tag, coffee: Coffee, car: Car,
  shirt: Shirt, phone: Smartphone, dumbbell: Dumbbell, book: BookOpen, music: Music, pet: PawPrint, kid: Baby, tool: Wrench,
};
export const ICON_LABEL: Record<string, string> = {
  basket: 'Einkaufskorb', food: 'Besteck', bag: 'Einkaufstasche', train: 'Bahn', ticket: 'Ticket', drop: 'Tropfen', health: 'Herz', gift: 'Geschenk',
  plane: 'Flugzeug', home: 'Haus', repeat: 'Wiederholung', shield: 'Schild', work: 'Aktentasche', coins: 'Münzen', tag: 'Etikett', coffee: 'Kaffee', car: 'Auto',
  shirt: 'T-Shirt', phone: 'Handy', dumbbell: 'Hantel', book: 'Buch', music: 'Musik', pet: 'Pfote', kid: 'Baby', tool: 'Werkzeug',
};
const ACCOUNT_ICONS: Record<AccountKind, LucideIcon> = { giro: CreditCard, cash: Banknote, savings: PiggyBank, invest: TrendingUp };

/** Money that only changes places, wherever it is listed. The repeat arrows mean a subscription. */
export const TransferIcon = () => <ArrowLeftRight size={24} strokeWidth={1.75} aria-hidden />;

export function CategoryIcon({ icon, size = 22 }: { icon: string | undefined; size?: number }) {
  const I = CATEGORY_ICONS[icon ?? ''] ?? Tag;
  return <I size={size} strokeWidth={1.75} aria-hidden />;
}
export function AccountIcon({ kind, size = 22 }: { kind: AccountKind; size?: number }) {
  const I = ACCOUNT_ICONS[kind];
  return <I size={size} strokeWidth={1.75} aria-hidden />;
}
