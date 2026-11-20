// "Products / order summary" sheet: pick products with quantities, then send them as
// cards or as an order summary (SmartBiz web custom/docs/specs/product-cards.md §7), within the
// stock (product-stock.md §7).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTailwind } from '@/theme/useTailwind';
import { useRefsContext } from '@/context';
import { Button } from '@/components-next';
import { Sheet } from '@/components-next/common/sheet/Sheet';
import { CheckedIcon, UncheckedIcon } from '@/svg-icons';
import i18n from '@/i18n';
import { showToast } from '@/utils/toastUtils';
import {
  CatalogService,
  MAX_CARDS,
  MAX_ORDER_ITEMS,
  STOCK_LABEL_STYLE,
  clampQuantity,
  formatMoney,
  isValidFee,
  maxQuantity,
  orderTotal,
  overStock,
  stockLabel,
  toCents,
  type CatalogProduct,
  type OrderLine,
} from '@/store/catalog/catalogService';
import { usePromptPayAvailable } from '../payments/usePromptPayAvailable';

const SEARCH_DELAY_MS = 300;

type ProductPickerSheetProps = { conversationId: number };

export const ProductPickerSheet = ({ conversationId }: ProductPickerSheetProps) => {
  const tailwind = useTailwind();
  const { bottom } = useSafeAreaInsets();
  const { productPickerSheetRef } = useRefsContext();
  const canRequestPayment = usePromptPayAvailable(conversationId);

  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<'pick' | 'order'>('pick');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CatalogProduct[]>([]);
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [shipping, setShipping] = useState('');
  const [discount, setDiscount] = useState('');
  const [note, setNote] = useState('');
  const [requestPayment, setRequestPayment] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const [searchRound, setSearchRound] = useState(0);

  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      CatalogService.search(query)
        .then(products => {
          if (!active) return;
          setResults(products);
          // Selected products pick up their fresh stock.
          const fresh = new Map(products.map(product => [product.id, product]));
          setLines(current =>
            current.map(line => ({ ...line, product: fresh.get(line.product.id) ?? line.product })),
          );
        })
        .catch(() => active && setResults([]));
    }, SEARCH_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, isOpen, searchRound]);

  const reset = useCallback(() => {
    setIsOpen(false);
    setStep('pick');
    setQuery('');
    setResults([]);
    setLines([]);
    setShipping('');
    setDiscount('');
    setNote('');
    setRequestPayment(false);
    setIsSending(false);
  }, []);

  const lineOf = (product: CatalogProduct) => lines.find(line => line.product.id === product.id);

  const toggle = (product: CatalogProduct) =>
    setLines(current =>
      current.some(line => line.product.id === product.id)
        ? current.filter(line => line.product.id !== product.id)
        : [...current, { product, quantity: 1 }],
    );

  const changeQuantity = (product: CatalogProduct, delta: number) =>
    setLines(current =>
      current.map(line =>
        line.product.id === product.id
          ? {
              ...line,
              quantity: Math.min(clampQuantity(line.quantity + delta), maxQuantity(product)),
            }
          : line,
      ),
    );

  const stockIssues = overStock(lines).map(line =>
    i18n.t('CATALOG.STOCK.OVER', { name: line.product.name, count: line.product.stock ?? 0 }),
  );
  const canOrder = lines.length >= 1 && lines.length <= MAX_ORDER_ITEMS && stockIssues.length === 0;

  const total = useMemo(() => orderTotal(lines, shipping, discount), [lines, shipping, discount]);
  const feesValid = isValidFee(shipping) && isValidFee(discount);
  const orderError = !feesValid
    ? i18n.t('CATALOG.FEE_INVALID')
    : total < 0
      ? i18n.t('CATALOG.TOTAL_NEGATIVE')
      : requestPayment && total < 1
        ? i18n.t('CATALOG.TOTAL_ZERO')
        : '';

  const finish = (result: { ok: boolean; error?: string }, sentKey: string) => {
    setIsSending(false);
    if (result.ok) {
      showToast({ message: i18n.t(sentKey) });
      productPickerSheetRef.current?.dismiss();
    } else {
      showToast({ message: result.error || i18n.t('CATALOG.SEND_ERROR') });
    }
  };

  const sendCards = async () => {
    if (isSending || lines.length < 1 || lines.length > MAX_CARDS) return;
    setIsSending(true);
    const result = await CatalogService.sendCards(
      conversationId,
      lines.map(line => line.product.id),
    );
    finish(result, 'CATALOG.CARDS_SENT');
  };

  const sendOrder = async () => {
    if (isSending || orderError || !canOrder) return;
    setIsSending(true);
    const result = await CatalogService.sendOrder(conversationId, {
      lines,
      shipping,
      discount,
      note,
      requestPayment: canRequestPayment && requestPayment,
    });
    finish(result, 'CATALOG.ORDER_SENT');
    // Someone else sold the last pieces: show the stock as it is now.
    if (!result.ok && result.code === 'out_of_stock') {
      setStep('pick');
      setSearchRound(round => round + 1);
    }
  };

  const fieldStyle = tailwind.style(
    'px-3 py-2.5 rounded-[10px] border border-blackA-A4 text-base font-inter-420-20 text-gray-950',
  );

  const renderPick = () => (
    <>
      <View style={tailwind.style('px-4 pb-2')}>
        <TextInput
          testID="catalog-search"
          value={query}
          onChangeText={setQuery}
          placeholder={i18n.t('CATALOG.SEARCH')}
          placeholderTextColor={tailwind.color('text-gray-500')}
          autoCorrect={false}
          style={fieldStyle}
        />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" style={tailwind.style('flex-1 px-4')}>
        {results.length === 0 && (
          <Text
            style={tailwind.style('py-6 text-center text-sm font-inter-normal-20 text-gray-700')}>
            {i18n.t('CATALOG.EMPTY')}
          </Text>
        )}
        {results.map(product => {
          const line = lineOf(product);
          const label = stockLabel(product);
          return (
            <View
              key={product.id}
              style={tailwind.style('flex-row items-center py-2 border-b border-blackA-A3')}>
              <Pressable
                testID={`catalog-row-${product.id}`}
                onPress={() => toggle(product)}
                style={tailwind.style('flex-row items-center flex-1')}>
                <View style={tailwind.style('w-6 h-6 mr-3')}>
                  {line ? <CheckedIcon /> : <UncheckedIcon />}
                </View>
                {product.thumb_url ? (
                  <Image
                    source={{ uri: product.thumb_url }}
                    style={tailwind.style('w-10 h-10 rounded-lg mr-3')}
                  />
                ) : (
                  <View style={tailwind.style('w-10 h-10 rounded-lg mr-3 bg-blackA-A3')} />
                )}
                <View style={tailwind.style('flex-1')}>
                  <Text
                    numberOfLines={1}
                    style={tailwind.style('text-base font-inter-medium-24 text-gray-950')}>
                    {product.name}
                  </Text>
                  <View style={tailwind.style('flex-row items-center gap-2')}>
                    <Text style={tailwind.style('text-sm font-inter-normal-20 text-gray-700')}>
                      {formatMoney(toCents(product.price))}
                    </Text>
                    {label && (
                      <Text
                        testID={`catalog-stock-${product.id}`}
                        style={tailwind.style(
                          'px-1.5 rounded text-xs font-inter-medium-24',
                          STOCK_LABEL_STYLE[label.key],
                        )}>
                        {i18n.t(`CATALOG.STOCK.${label.key}`, { count: label.count })}
                      </Text>
                    )}
                  </View>
                </View>
              </Pressable>
              {line && (
                <View style={tailwind.style('flex-row items-center')}>
                  <Pressable
                    testID={`catalog-minus-${product.id}`}
                    onPress={() => changeQuantity(product, -1)}
                    style={tailwind.style(
                      'w-8 h-8 items-center justify-center rounded-lg bg-blackA-A3',
                    )}>
                    <Text style={tailwind.style('text-base text-gray-950')}>−</Text>
                  </Pressable>
                  <Text style={tailwind.style('w-9 text-center text-base text-gray-950')}>
                    {line.quantity}
                  </Text>
                  <Pressable
                    testID={`catalog-plus-${product.id}`}
                    onPress={() => changeQuantity(product, 1)}
                    style={tailwind.style(
                      'w-8 h-8 items-center justify-center rounded-lg bg-blackA-A3',
                    )}>
                    <Text style={tailwind.style('text-base text-gray-950')}>+</Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
      <View style={tailwind.style('px-4 pt-3 gap-2', `pb-[${bottom + 12}px]`)}>
        {stockIssues.length > 0 && (
          <Text
            testID="catalog-stock-issues"
            style={tailwind.style('text-sm font-inter-normal-20 text-ruby-800')}>
            {`${i18n.t('CATALOG.STOCK.ORDER_BLOCKED')}: ${stockIssues.join(', ')}`}
          </Text>
        )}
        <Text style={tailwind.style('text-sm font-inter-normal-20 text-gray-700')}>
          {i18n.t('CATALOG.SELECTED', { count: lines.length })}
        </Text>
        <Button
          text={i18n.t('CATALOG.SEND_CARDS')}
          disabled={lines.length < 1 || lines.length > MAX_CARDS || isSending}
          handlePress={sendCards}
        />
        <Button
          variant="secondary"
          text={i18n.t('CATALOG.ORDER')}
          disabled={!canOrder}
          handlePress={() => setStep('order')}
        />
      </View>
    </>
  );

  const renderOrder = () => (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={tailwind.style('px-4', `pb-[${bottom + 12}px]`)}>
      {lines.map(line => (
        <View key={line.product.id} style={tailwind.style('flex-row justify-between py-1')}>
          <Text
            numberOfLines={1}
            style={tailwind.style('flex-1 mr-3 text-base font-inter-normal-20 text-gray-950')}>
            {line.product.name} × {line.quantity}
          </Text>
          <Text style={tailwind.style('text-base font-inter-normal-20 text-gray-950')}>
            {formatMoney(toCents(line.product.price) * line.quantity)}
          </Text>
        </View>
      ))}
      <View style={tailwind.style('flex-row gap-3 mt-4')}>
        <View style={tailwind.style('flex-1')}>
          <Text style={tailwind.style('mb-1.5 text-sm font-inter-medium-24 text-gray-950')}>
            {i18n.t('CATALOG.SHIPPING')}
          </Text>
          <TextInput
            testID="catalog-shipping"
            value={shipping}
            onChangeText={setShipping}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={tailwind.color('text-gray-500')}
            style={fieldStyle}
          />
        </View>
        <View style={tailwind.style('flex-1')}>
          <Text style={tailwind.style('mb-1.5 text-sm font-inter-medium-24 text-gray-950')}>
            {i18n.t('CATALOG.DISCOUNT')}
          </Text>
          <TextInput
            testID="catalog-discount"
            value={discount}
            onChangeText={setDiscount}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={tailwind.color('text-gray-500')}
            style={fieldStyle}
          />
        </View>
      </View>
      <Text style={tailwind.style('mt-4 mb-1.5 text-sm font-inter-medium-24 text-gray-950')}>
        {i18n.t('CATALOG.NOTE')}
      </Text>
      <TextInput
        testID="catalog-note"
        value={note}
        onChangeText={setNote}
        maxLength={255}
        style={fieldStyle}
      />
      <View style={tailwind.style('flex-row justify-between mt-4')}>
        <Text style={tailwind.style('text-lg font-inter-semibold-20 text-gray-950')}>
          {i18n.t('CATALOG.TOTAL')}
        </Text>
        <Text style={tailwind.style('text-lg font-inter-semibold-20 text-gray-950')}>
          {formatMoney(total)}
        </Text>
      </View>
      {canRequestPayment && (
        <Pressable
          testID="catalog-request-payment"
          onPress={() => setRequestPayment(value => !value)}
          style={tailwind.style('flex-row items-center mt-3')}>
          <View style={tailwind.style('w-6 h-6 mr-2')}>
            {requestPayment ? <CheckedIcon /> : <UncheckedIcon />}
          </View>
          <Text style={tailwind.style('flex-1 text-base font-inter-normal-20 text-gray-950')}>
            {i18n.t('CATALOG.REQUEST_PAYMENT')}
          </Text>
        </Pressable>
      )}
      {orderError !== '' && (
        <Text style={tailwind.style('mt-3 text-sm font-inter-normal-20 text-ruby-800')}>
          {orderError}
        </Text>
      )}
      <View style={tailwind.style('mt-5 gap-2')}>
        <Button
          text={i18n.t('CATALOG.SEND_ORDER')}
          disabled={orderError !== '' || !canOrder || isSending}
          handlePress={sendOrder}
        />
        <Button
          variant="secondary"
          text={i18n.t('CATALOG.BACK')}
          handlePress={() => setStep('pick')}
        />
      </View>
    </ScrollView>
  );

  return (
    <Sheet
      ref={productPickerSheetRef}
      detents={[0.85]}
      // Without scrollable TrueSheet hugs content height, so the flex-1 body collapses to 0.
      scrollable
      onPresent={() => setIsOpen(true)}
      onDismiss={reset}>
      <View style={tailwind.style('flex-1 pt-2')}>
        <Text style={tailwind.style('px-4 pb-3 text-lg font-inter-semibold-20 text-gray-950')}>
          {step === 'pick' ? i18n.t('CATALOG.TITLE') : i18n.t('CATALOG.ORDER_TITLE')}
        </Text>
        {step === 'pick' ? renderPick() : renderOrder()}
      </View>
    </Sheet>
  );
};
