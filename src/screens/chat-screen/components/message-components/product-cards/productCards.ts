// Cards messages (`content_type: cards`): Chatwoot bot cards and SmartBiz product
// cards (SmartBiz web custom/docs/specs/product-cards.md B4). SmartBiz adds a
// `products` snapshot with the image and product link that `items` leaves out.
import type { Message } from '@/types';

export const MAX_CARDS = 10;

export type CardView = {
  key: string;
  title: string;
  description: string;
  imageUrl: string | null;
  url: string | null;
};

type CardAction = { type?: string; uri?: string };
type CardItem = {
  title?: string;
  description?: string;
  mediaUrl?: string | null;
  actions?: CardAction[];
};
type CardProduct = { id?: number; imageUrl?: string | null; url?: string | null };

const linkOf = (actions: CardAction[] = []) =>
  actions.find(action => action.type === 'link' && action.uri)?.uri ?? null;

export const cardsOf = (message: Pick<Message, 'contentAttributes'>): CardView[] => {
  const attributes = (message.contentAttributes ?? {}) as {
    items?: CardItem[];
    products?: CardProduct[];
  };
  const items = Array.isArray(attributes.items) ? attributes.items : [];
  const products = Array.isArray(attributes.products) ? attributes.products : [];

  return items.slice(0, MAX_CARDS).map((item, index) => {
    const product = products[index];
    return {
      key: String(product?.id ?? index),
      title: item.title ?? '',
      description: item.description ?? '',
      imageUrl: item.mediaUrl || product?.imageUrl || null,
      url: linkOf(item.actions) || product?.url || null,
    };
  });
};
