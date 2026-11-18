import { cardsOf, MAX_CARDS } from '../productCards';
import type { Message } from '@/types';

const message = (contentAttributes: unknown) =>
  ({ contentAttributes }) as unknown as Pick<Message, 'contentAttributes'>;

describe('cardsOf', () => {
  it('uses the SmartBiz product snapshot for the image and link', () => {
    const cards = cardsOf(
      message({
        items: [
          { title: 'กระเป๋าผ้า', description: '199.00 บาท', actions: [] },
          { title: 'หมวกแก๊ป', description: '150.00 บาท', actions: [] },
        ],
        products: [
          { id: 3, imageUrl: 'https://shop.test/bag.png', url: 'https://shop.test/bag' },
          { id: 2, imageUrl: null, url: null },
        ],
      }),
    );

    expect(cards).toEqual([
      {
        key: '3',
        title: 'กระเป๋าผ้า',
        description: '199.00 บาท',
        imageUrl: 'https://shop.test/bag.png',
        url: 'https://shop.test/bag',
      },
      { key: '2', title: 'หมวกแก๊ป', description: '150.00 บาท', imageUrl: null, url: null },
    ]);
  });

  it('reads Chatwoot bot cards: media URL and the first link action', () => {
    const [card] = cardsOf(
      message({
        items: [
          {
            title: 'Plan',
            description: 'Monthly',
            mediaUrl: 'https://bot.test/plan.png',
            actions: [
              { type: 'postback', text: 'Buy', payload: 'BUY' },
              { type: 'link', text: 'More', uri: 'https://bot.test/plan' },
            ],
          },
        ],
      }),
    );

    expect(card).toMatchObject({
      key: '0',
      imageUrl: 'https://bot.test/plan.png',
      url: 'https://bot.test/plan',
    });
  });

  it('returns no cards without items and caps the list', () => {
    expect(cardsOf(message(null))).toEqual([]);
    expect(cardsOf(message({ items: 'oops' }))).toEqual([]);
    const many = Array.from({ length: 15 }, (_, i) => ({ title: `P${i}` }));
    expect(cardsOf(message({ items: many }))).toHaveLength(MAX_CARDS);
  });
});
