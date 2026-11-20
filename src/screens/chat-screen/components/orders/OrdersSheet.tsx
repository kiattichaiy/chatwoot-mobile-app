// "Orders" sheet: the conversation's orders with delivery status, ship / complete / cancel
// (SmartBiz web custom/docs/specs/order-fulfillment.md §7) and the recipient (shipping-labels.md §6).
import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTailwind } from '@/theme/useTailwind';
import { useRefsContext } from '@/context';
import { Button } from '@/components-next';
import { Sheet } from '@/components-next/common/sheet/Sheet';
import { CheckedIcon, UncheckedIcon } from '@/svg-icons';
import i18n from '@/i18n';
import { showToast } from '@/utils/toastUtils';
import { formatBaht } from '@/store/sales/salesService';
import { formatDate } from '@/utils/dateTimeUtils';
import {
  CARRIERS,
  CARRIER_LENGTH,
  ORDER_STATUS_STYLE,
  OrderService,
  PASTE_LIMIT,
  RECIPIENT_FIELDS,
  TRACKING_LENGTH,
  actionsFor,
  hasAddress,
  itemsText,
  recipientError,
  recipientText,
  trackingText,
  hasOtherOrders,
  type ChatOrder,
  type CustomerSummary,
  type HistoryOrder,
  type OrderAction,
  type OrderUpdate,
  type Recipient,
  type RecipientField,
} from '@/store/orders/orderService';

type Field = 'carrier' | 'tracking' | 'paste' | RecipientField;

type OrdersSheetProps = { conversationId: number };

export const OrdersSheet = ({ conversationId }: OrdersSheetProps) => {
  const tailwind = useTailwind();
  const { bottom } = useSafeAreaInsets();
  const { ordersSheetRef } = useRefsContext();

  const [orders, setOrders] = useState<ChatOrder[] | null>(null);
  const [savedRecipient, setSavedRecipient] = useState<Recipient | null>(null);
  const [customer, setCustomer] = useState<CustomerSummary | null>(null);
  const [history, setHistory] = useState<HistoryOrder[] | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyCount, setHistoryCount] = useState(0);
  const [historyPage, setHistoryPage] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [addressing, setAddressing] = useState<ChatOrder | null>(null);
  const [recipient, setRecipient] = useState<Recipient>({});
  const [pasted, setPasted] = useState('');
  const [parsing, setParsing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [shipping, setShipping] = useState<ChatOrder | null>(null);
  const [carrier, setCarrier] = useState('');
  const [tracking, setTracking] = useState('');
  const [notify, setNotify] = useState(true);
  const [focused, setFocused] = useState<Field | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const result = await OrderService.list(conversationId);
      setOrders(result.orders);
      setSavedRecipient(result.savedRecipient);
      setCustomer(result.customer);
    } catch {
      setFailed(true);
    }
  }, [conversationId]);

  const reset = () => {
    setOrders(null);
    setFailed(false);
    setBusyId(null);
    setShipping(null);
    setAddressing(null);
    setHistoryOpen(false);
    setHistory(null);
  };

  const loadHistory = async (page: number) => {
    setHistoryLoading(true);
    try {
      const result = await OrderService.history(conversationId, page);
      setHistory(current => (page === 1 ? result.orders : [...(current ?? []), ...result.orders]));
      setHistoryCount(result.count);
      setHistoryPage(page);
    } catch {
      showToast({ message: i18n.t('ORDERS.HISTORY.ERROR') });
    } finally {
      setHistoryLoading(false);
    }
  };

  const openHistory = () => {
    setHistoryOpen(true);
    setHistory(null);
    loadHistory(1);
  };

  const update = async (order: ChatOrder, payload: OrderUpdate) => {
    setBusyId(order.id);
    const result = await OrderService.update(conversationId, order.id, payload);
    setBusyId(null);
    if (!result.ok) {
      showToast({ message: result.error || i18n.t('ORDERS.UPDATE_ERROR') });
      return false;
    }
    showToast({ message: i18n.t('ORDERS.UPDATED') });
    await load();
    return true;
  };

  const startShipping = (order: ChatOrder) => {
    setShipping(order);
    setCarrier(order.carrier ?? '');
    setTracking(order.tracking_number ?? '');
    setNotify(true);
  };

  const confirmCancel = (order: ChatOrder) =>
    Alert.alert(i18n.t('ORDERS.CANCEL_TITLE', { code: order.code }), i18n.t('ORDERS.CANCEL_BODY'), [
      { text: i18n.t('ORDERS.KEEP'), style: 'cancel' },
      {
        text: i18n.t('ORDERS.CANCEL_CONFIRM'),
        style: 'destructive',
        onPress: () => update(order, { status: 'cancelled' }),
      },
    ]);

  const runAction = (order: ChatOrder, action: OrderAction) => {
    if (action === 'ship' || action === 'edit_tracking') startShipping(order);
    else if (action === 'cancel') confirmCancel(order);
    else update(order, { status: 'completed' });
  };

  const tooLong =
    carrier.trim().length > CARRIER_LENGTH || tracking.trim().length > TRACKING_LENGTH;

  const saveShipping = async () => {
    if (!shipping || tooLong) return;
    const done = await update(shipping, {
      status: 'shipped',
      carrier: carrier.trim(),
      tracking_number: tracking.trim(),
      notify,
    });
    if (done) setShipping(null);
  };

  const startAddressing = (order: ChatOrder) => {
    setAddressing(order);
    setRecipient({ ...(order.recipient ?? {}) });
    setPasted('');
  };

  const parsePasted = async () => {
    if (!addressing || !pasted.trim()) return;
    setParsing(true);
    const parsed = await OrderService.parseRecipient(conversationId, pasted);
    setParsing(false);
    if (!parsed) {
      showToast({ message: i18n.t('ORDERS.RECIPIENT.PARSE_ERROR') });
      return;
    }
    setRecipient(current => ({
      ...current,
      ...Object.fromEntries(
        RECIPIENT_FIELDS.filter(field => parsed[field]).map(field => [field, parsed[field]]),
      ),
    }));
  };

  const recipientProblem = recipientError(recipient);

  const saveRecipient = async () => {
    if (!addressing || recipientProblem) return;
    setBusyId(addressing.id);
    const result = await OrderService.updateRecipient(conversationId, addressing.id, recipient);
    setBusyId(null);
    if (!result.ok) {
      showToast({ message: result.error || i18n.t('ORDERS.UPDATE_ERROR') });
      return;
    }
    showToast({ message: i18n.t('ORDERS.RECIPIENT.SAVED') });
    setAddressing(null);
    await load();
  };

  const inputStyle = (field: Field) =>
    tailwind.style(
      'px-3 py-2.5 rounded-[10px] border text-base font-inter-420-20 text-gray-950',
      focused === field ? 'border-blue-700' : 'border-blackA-A4',
    );

  const renderOrder = (order: ChatOrder) => (
    <View
      key={order.id}
      testID={`order-${order.code}`}
      style={tailwind.style('py-3 border-b border-gray-100')}>
      <View style={tailwind.style('flex-row items-center justify-between')}>
        <Text style={tailwind.style('text-base font-inter-medium-24 text-gray-950')}>
          {`#${order.code} · ${formatBaht(order.total)} ${i18n.t('SALES.BAHT')}`}
        </Text>
        <Text
          style={tailwind.style(
            'px-2 py-0.5 text-xs rounded-full overflow-hidden',
            ORDER_STATUS_STYLE[order.status],
          )}>
          {i18n.t(`ORDERS.STATUS.${order.status.toUpperCase()}`)}
        </Text>
      </View>
      <Text style={tailwind.style('pt-1 text-sm text-gray-700')}>{itemsText(order.items)}</Text>
      {trackingText(order) !== '' && (
        <Text style={tailwind.style('pt-0.5 text-sm text-gray-950')}>{trackingText(order)}</Text>
      )}
      <Text style={tailwind.style('pt-0.5 text-xs text-gray-700')}>
        {i18n.t(`SALES.STATUS.${order.payment_status.toUpperCase()}`)}
      </Text>
      {order.status !== 'cancelled' && (
        <Text
          testID={`order-${order.code}-recipient`}
          style={tailwind.style(
            'pt-1 text-sm',
            hasAddress(order.recipient) ? 'text-gray-950' : 'text-gray-500',
          )}>
          {recipientText(order.recipient) || i18n.t('ORDERS.RECIPIENT.NONE')}
        </Text>
      )}
      {order.status !== 'cancelled' && (
        <View style={tailwind.style('flex-row flex-wrap gap-2 pt-2')}>
          <Pressable
            testID={`order-${order.code}-address`}
            disabled={busyId !== null}
            onPress={() => startAddressing(order)}
            style={tailwind.style(
              'px-3 py-1.5 rounded-full bg-gray-100',
              busyId !== null ? 'opacity-50' : '',
            )}>
            <Text style={tailwind.style('text-sm font-inter-medium-24 text-gray-900')}>
              {i18n.t('ORDERS.RECIPIENT.ACTION')}
            </Text>
          </Pressable>
          {actionsFor(order).map(action => (
            <Pressable
              key={action}
              testID={`order-${order.code}-${action}`}
              disabled={busyId !== null}
              onPress={() => runAction(order, action)}
              style={tailwind.style(
                'px-3 py-1.5 rounded-full',
                action === 'cancel' ? 'bg-gray-100' : 'bg-blue-100',
                busyId !== null ? 'opacity-50' : '',
              )}>
              <Text
                style={tailwind.style(
                  'text-sm font-inter-medium-24',
                  action === 'cancel' ? 'text-gray-900' : 'text-blue-900',
                )}>
                {i18n.t(`ORDERS.ACTIONS.${action.toUpperCase()}`)}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );

  const renderRecipient = (order: ChatOrder) => (
    <>
      <Text style={tailwind.style('mb-1.5 text-sm font-inter-medium-24 text-gray-950')}>
        {i18n.t('ORDERS.RECIPIENT.PASTE')}
      </Text>
      <TextInput
        testID="order-recipient-paste"
        value={pasted}
        onChangeText={setPasted}
        onFocus={() => setFocused('paste')}
        onBlur={() => setFocused(null)}
        multiline
        maxLength={PASTE_LIMIT}
        textAlignVertical="top"
        placeholder={i18n.t('ORDERS.RECIPIENT.PASTE_PLACEHOLDER')}
        placeholderTextColor={tailwind.color('text-gray-500')}
        style={[inputStyle('paste'), tailwind.style('min-h-[80px]')]}
      />
      <View style={tailwind.style('flex-row flex-wrap gap-2 pt-2')}>
        <Pressable
          testID="order-recipient-parse"
          disabled={!pasted.trim() || parsing}
          onPress={parsePasted}
          style={tailwind.style(
            'px-3 py-1.5 rounded-full bg-blue-100',
            !pasted.trim() || parsing ? 'opacity-50' : '',
          )}>
          <Text style={tailwind.style('text-sm font-inter-medium-24 text-blue-900')}>
            {i18n.t('ORDERS.RECIPIENT.PARSE')}
          </Text>
        </Pressable>
        {savedRecipient && (
          <Pressable
            testID="order-recipient-use-saved"
            onPress={() => setRecipient({ ...savedRecipient })}
            style={tailwind.style('px-3 py-1.5 rounded-full bg-gray-100')}>
            <Text style={tailwind.style('text-sm font-inter-medium-24 text-gray-900')}>
              {i18n.t('ORDERS.RECIPIENT.USE_SAVED')}
            </Text>
          </Pressable>
        )}
      </View>
      {RECIPIENT_FIELDS.map(field => (
        <View key={field}>
          <Text style={tailwind.style('mt-4 mb-1.5 text-sm font-inter-medium-24 text-gray-950')}>
            {i18n.t(`ORDERS.RECIPIENT.${field.toUpperCase()}`)}
          </Text>
          <TextInput
            testID={`order-recipient-${field}`}
            value={recipient[field] ?? ''}
            onChangeText={value => setRecipient(current => ({ ...current, [field]: value }))}
            onFocus={() => setFocused(field)}
            onBlur={() => setFocused(null)}
            multiline={field === 'address'}
            keyboardType={
              field === 'postal_code' ? 'number-pad' : field === 'phone' ? 'phone-pad' : 'default'
            }
            style={inputStyle(field)}
          />
        </View>
      ))}
      {recipientProblem !== '' && (
        <Text style={tailwind.style('pt-1 text-xs text-ruby-800')}>
          {i18n.t(`ORDERS.RECIPIENT.${recipientProblem}`)}
        </Text>
      )}
      <View style={tailwind.style('mt-5 gap-2')}>
        <Button
          text={i18n.t('ORDERS.SAVE')}
          disabled={recipientProblem !== '' || busyId !== null}
          handlePress={saveRecipient}
        />
        <Button
          variant="secondary"
          text={i18n.t('ORDERS.BACK')}
          handlePress={() => setAddressing(null)}
        />
      </View>
      <Text style={tailwind.style('pt-3 text-xs text-gray-700')}>
        {`#${order.code} · ${itemsText(order.items)}`}
      </Text>
    </>
  );

  const renderSummary = () => {
    if (!customer) return null;
    const total = customer.orders_count + customer.cancelled_count;
    return (
      <View testID="customer-summary" style={tailwind.style('py-2 border-b border-gray-100')}>
        <Text style={tailwind.style('text-sm text-gray-950')}>
          {customer.orders_count > 0
            ? `${i18n.t('ORDERS.HISTORY.SUMMARY', {
                count: customer.orders_count,
                amount: formatBaht(customer.total),
              })}${
                customer.last_order_at
                  ? ` · ${i18n.t('ORDERS.HISTORY.LAST', { date: formatDate(customer.last_order_at) })}`
                  : ''
              }`
            : i18n.t('ORDERS.HISTORY.NONE')}
        </Text>
        {hasOtherOrders(customer, orders?.length ?? 0) && (
          <Pressable
            testID="customer-history-open"
            onPress={openHistory}
            style={tailwind.style('self-start mt-2 px-3 py-1.5 rounded-full bg-gray-100')}>
            <Text style={tailwind.style('text-sm font-inter-medium-24 text-gray-900')}>
              {i18n.t('ORDERS.HISTORY.ALL', { count: total })}
            </Text>
          </Pressable>
        )}
      </View>
    );
  };

  const renderHistoryOrder = (order: HistoryOrder) => (
    <View
      key={order.id}
      testID={`history-${order.code}`}
      style={tailwind.style('py-3 border-b border-gray-100')}>
      <View style={tailwind.style('flex-row items-center justify-between')}>
        <Text style={tailwind.style('text-base font-inter-medium-24 text-gray-950')}>
          {`#${order.code} · ${formatBaht(order.total)} ${i18n.t('SALES.BAHT')}`}
        </Text>
        <Text
          style={tailwind.style(
            'px-2 py-0.5 text-xs rounded-full overflow-hidden',
            ORDER_STATUS_STYLE[order.status],
          )}>
          {i18n.t(`ORDERS.STATUS.${order.status.toUpperCase()}`)}
        </Text>
      </View>
      <Text style={tailwind.style('pt-1 text-sm text-gray-700')}>{itemsText(order.items)}</Text>
      <Text style={tailwind.style('pt-0.5 text-xs text-gray-700')}>
        {[order.inbox_name, formatDate(order.created_at)].filter(Boolean).join(' · ')}
        {order.current ? ` · ${i18n.t('ORDERS.HISTORY.THIS_CHAT')}` : ''}
      </Text>
    </View>
  );

  const renderHistory = () => (
    <>
      {history === null ? (
        <Text style={tailwind.style('py-6 text-center text-gray-700')}>
          {i18n.t('ORDERS.LOADING')}
        </Text>
      ) : (
        history.map(renderHistoryOrder)
      )}
      <View style={tailwind.style('mt-4 gap-2')}>
        {history !== null && history.length < historyCount && (
          <Button
            variant="secondary"
            text={i18n.t('ORDERS.HISTORY.MORE')}
            disabled={historyLoading}
            handlePress={() => loadHistory(historyPage + 1)}
          />
        )}
        <Button
          variant="secondary"
          text={i18n.t('ORDERS.BACK')}
          handlePress={() => setHistoryOpen(false)}
        />
      </View>
    </>
  );

  const renderList = () => {
    if (failed)
      return (
        <Pressable onPress={load} style={tailwind.style('p-4 rounded-xl bg-ruby-100')}>
          <Text style={tailwind.style('text-sm text-ruby-900')}>{i18n.t('ORDERS.ERROR')}</Text>
        </Pressable>
      );
    if (!orders)
      return (
        <Text style={tailwind.style('py-6 text-center text-gray-700')}>
          {i18n.t('ORDERS.LOADING')}
        </Text>
      );
    return (
      <>
        {renderSummary()}
        {orders.length ? (
          orders.map(renderOrder)
        ) : (
          <Text style={tailwind.style('py-6 text-center text-sm text-gray-700')}>
            {i18n.t('ORDERS.EMPTY')}
          </Text>
        )}
      </>
    );
  };

  const renderShipping = (order: ChatOrder) => (
    <>
      <Text style={tailwind.style('mb-1.5 text-sm font-inter-medium-24 text-gray-950')}>
        {i18n.t('ORDERS.CARRIER')}
      </Text>
      <TextInput
        testID="order-carrier"
        value={carrier}
        onChangeText={setCarrier}
        onFocus={() => setFocused('carrier')}
        onBlur={() => setFocused(null)}
        placeholder={i18n.t('ORDERS.CARRIER_PLACEHOLDER')}
        placeholderTextColor={tailwind.color('text-gray-500')}
        style={inputStyle('carrier')}
      />
      <View style={tailwind.style('flex-row flex-wrap gap-2 pt-2')}>
        {CARRIERS.map(name => (
          <Pressable
            key={name}
            testID={`order-carrier-${name}`}
            onPress={() => setCarrier(name)}
            style={tailwind.style(
              'px-3 py-1 rounded-full border',
              carrier === name ? 'border-blue-700 bg-blue-100' : 'border-gray-200',
            )}>
            <Text style={tailwind.style('text-sm text-gray-950')}>{name}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={tailwind.style('mt-4 mb-1.5 text-sm font-inter-medium-24 text-gray-950')}>
        {i18n.t('ORDERS.TRACKING')}
      </Text>
      <TextInput
        testID="order-tracking"
        value={tracking}
        onChangeText={setTracking}
        onFocus={() => setFocused('tracking')}
        onBlur={() => setFocused(null)}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder={i18n.t('ORDERS.TRACKING_PLACEHOLDER')}
        placeholderTextColor={tailwind.color('text-gray-500')}
        style={inputStyle('tracking')}
      />
      {tooLong && (
        <Text style={tailwind.style('pt-1 text-xs text-ruby-800')}>
          {i18n.t('ORDERS.TOO_LONG')}
        </Text>
      )}
      <Pressable
        testID="order-notify"
        onPress={() => setNotify(value => !value)}
        style={tailwind.style('flex-row items-center mt-4')}>
        <View style={tailwind.style('w-6 h-6 mr-2')}>
          {notify ? <CheckedIcon /> : <UncheckedIcon />}
        </View>
        <Text style={tailwind.style('flex-1 text-base font-inter-normal-20 text-gray-950')}>
          {i18n.t('ORDERS.NOTIFY')}
        </Text>
      </Pressable>
      <View style={tailwind.style('mt-5 gap-2')}>
        <Button
          text={i18n.t('ORDERS.SAVE')}
          disabled={tooLong || busyId !== null}
          handlePress={saveShipping}
        />
        <Button
          variant="secondary"
          text={i18n.t('ORDERS.BACK')}
          handlePress={() => setShipping(null)}
        />
      </View>
      <Text style={tailwind.style('pt-3 text-xs text-gray-700')}>
        {`#${order.code} · ${itemsText(order.items)}`}
      </Text>
    </>
  );

  return (
    <Sheet ref={ordersSheetRef} detents={[0.85]} scrollable onPresent={load} onDismiss={reset}>
      <View style={tailwind.style('flex-1 pt-2')}>
        <Text style={tailwind.style('px-4 pb-1 text-lg font-inter-semibold-20 text-gray-950')}>
          {shipping
            ? i18n.t('ORDERS.SHIP_TITLE', { code: shipping.code })
            : addressing
              ? i18n.t('ORDERS.RECIPIENT.TITLE', { code: addressing.code })
              : historyOpen
                ? i18n.t('ORDERS.HISTORY.TITLE')
                : i18n.t('ORDERS.TITLE')}
        </Text>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={tailwind.style('px-4', `pb-[${bottom + 16}px]`)}>
          {shipping
            ? renderShipping(shipping)
            : addressing
              ? renderRecipient(addressing)
              : historyOpen
                ? renderHistory()
                : renderList()}
        </ScrollView>
      </View>
    </Sheet>
  );
};
