// SmartBiz: Settings → Sales (web custom/docs/specs/sales-report.md §7).
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { FullScreenPage } from '@/navigation/split/FullScreenPage';
import { PageHeader } from '@/navigation/split/PageHeader';
import type { TabBarExcludedScreenParamList } from '@/navigation/tabs/AppTabs';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';
import {
  PERIODS,
  SalesService,
  formatBaht,
  type PaymentStatus,
  type Period,
  type SalesReport,
} from '@/store/sales/salesService';
import { ORDER_STATUS_STYLE } from '@/store/orders/orderService';

type SalesReportScreenProps = NativeStackScreenProps<TabBarExcludedScreenParamList, 'SalesReport'>;

const STATUS_STYLE: Record<PaymentStatus, string> = {
  paid: 'bg-teal-100 text-teal-900',
  pending: 'bg-amber-100 text-amber-900',
  review: 'bg-amber-100 text-amber-900',
  cancelled: 'bg-ruby-100 text-ruby-900',
  none: 'bg-gray-100 text-gray-800',
};

const SalesReportScreen = ({ navigation }: SalesReportScreenProps) => {
  const tailwind = useTailwind();
  const { bottom } = useSafeAreaInsets();
  const [days, setDays] = useState<Period>(7);
  const [report, setReport] = useState<SalesReport | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (period: Period) => {
    setFailed(false);
    try {
      setReport(await SalesService.getReport(period));
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    load(days);
  }, [days, load]);

  const refresh = async () => {
    setRefreshing(true);
    await load(days);
    setRefreshing(false);
  };

  const summary = report?.summary;
  const cards = summary
    ? [
        {
          key: 'orders_total',
          label: i18n.t('SALES.ORDERS_TOTAL'),
          value: formatBaht(summary.orders_total),
          baht: true,
        },
        {
          key: 'orders_count',
          label: i18n.t('SALES.ORDERS_COUNT'),
          value: String(summary.orders_count),
          note:
            summary.to_ship_count !== undefined
              ? i18n.t('SALES.TO_SHIP', { count: summary.to_ship_count })
              : undefined,
        },
        {
          key: 'paid_total',
          label: i18n.t('SALES.PAID_TOTAL'),
          value: formatBaht(summary.paid_total),
          baht: true,
        },
        {
          key: 'outstanding_total',
          label: i18n.t('SALES.OUTSTANDING_TOTAL'),
          value: formatBaht(summary.outstanding_total),
          baht: true,
        },
      ]
    : [];
  const isEmpty =
    !!summary && !summary.orders_count && !summary.paid_count && !summary.outstanding_count;

  const sectionTitle = (title: string) => (
    <Text style={tailwind.style('px-4 pt-6 pb-2 text-sm font-inter-medium-24 text-gray-800')}>
      {title}
    </Text>
  );
  const row = (key: string | number, left: React.ReactNode, right: React.ReactNode) => (
    <View
      key={key}
      style={tailwind.style(
        'flex-row items-center justify-between px-4 py-3 border-b border-gray-100',
      )}>
      <View style={tailwind.style('flex-1 pr-3')}>{left}</View>
      {right}
    </View>
  );

  return (
    <FullScreenPage background="bg-gray-50">
      <PageHeader title={i18n.t('SALES.TITLE')} onBack={navigation.goBack} />
      <View style={tailwind.style('flex-row gap-2 px-4 pt-2 pb-1')}>
        {PERIODS.map(period => (
          <Pressable
            key={period}
            testID={`sales-period-${period}`}
            onPress={() => setDays(period)}
            style={tailwind.style(
              'px-3 py-1.5 rounded-full',
              days === period ? 'bg-blue-800' : 'bg-white border border-gray-200',
            )}>
            <Text
              style={tailwind.style(
                'text-sm font-inter-medium-24',
                days === period ? 'text-white' : 'text-gray-900',
              )}>
              {period === 1 ? i18n.t('SALES.TODAY') : i18n.t('SALES.DAYS', { count: period })}
            </Text>
          </Pressable>
        ))}
      </View>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        contentContainerStyle={{ paddingBottom: bottom + 24 }}>
        {failed ? (
          <Pressable
            onPress={() => load(days)}
            style={tailwind.style('m-4 p-4 rounded-xl bg-ruby-100')}>
            <Text style={tailwind.style('text-sm text-ruby-900')}>{i18n.t('SALES.ERROR')}</Text>
          </Pressable>
        ) : !report ? (
          <Text style={tailwind.style('p-6 text-center text-gray-700')}>
            {i18n.t('SALES.LOADING')}
          </Text>
        ) : (
          <>
            <View style={tailwind.style('flex-row flex-wrap px-3 pt-2')} testID="sales-cards">
              {cards.map(card => (
                <View key={card.key} style={tailwind.style('w-1/2 p-1')}>
                  <View style={tailwind.style('p-3 rounded-2xl bg-white')}>
                    <Text style={tailwind.style('text-xs text-gray-700')}>{card.label}</Text>
                    <Text
                      testID={`sales-card-${card.key}`}
                      style={tailwind.style('pt-1 text-lg font-inter-580-24 text-gray-950')}>
                      {card.value}
                      {card.baht ? (
                        <Text style={tailwind.style('text-xs text-gray-700')}>
                          {` ${i18n.t('SALES.BAHT')}`}
                        </Text>
                      ) : null}
                    </Text>
                    {'note' in card && card.note ? (
                      <Text style={tailwind.style('pt-0.5 text-xs text-gray-700')}>
                        {card.note}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
            {isEmpty ? (
              <Text style={tailwind.style('px-6 pt-6 text-center text-sm text-gray-700')}>
                {i18n.t('SALES.EMPTY')}
              </Text>
            ) : (
              <>
                {sectionTitle(i18n.t('SALES.AGENTS'))}
                <View style={tailwind.style('mx-4 rounded-2xl bg-white overflow-hidden')}>
                  {report.agents.map(agent =>
                    row(
                      agent.id ?? 'none',
                      <Text style={tailwind.style('text-sm text-gray-950')}>{agent.name}</Text>,
                      <Text style={tailwind.style('text-sm text-gray-900')}>
                        {formatBaht(agent.orders_total)}
                      </Text>,
                    ),
                  )}
                </View>
                {report.products.length > 0 && (
                  <>
                    {sectionTitle(i18n.t('SALES.PRODUCTS'))}
                    <View style={tailwind.style('mx-4 rounded-2xl bg-white overflow-hidden')}>
                      {report.products.map(product =>
                        row(
                          product.product_id,
                          <Text style={tailwind.style('text-sm text-gray-950')}>
                            {`${product.name} × ${product.quantity}`}
                          </Text>,
                          <Text style={tailwind.style('text-sm text-gray-900')}>
                            {formatBaht(product.revenue)}
                          </Text>,
                        ),
                      )}
                    </View>
                  </>
                )}
                {report.recent_orders.length > 0 && (
                  <>
                    {sectionTitle(i18n.t('SALES.ORDERS'))}
                    <View style={tailwind.style('mx-4 rounded-2xl bg-white overflow-hidden')}>
                      {report.recent_orders.map(order => (
                        <Pressable
                          key={order.id}
                          testID={`sales-order-${order.code}`}
                          onPress={() =>
                            navigation.navigate('ChatScreen', {
                              conversationId: order.conversation_id,
                            })
                          }>
                          {row(
                            order.id,
                            <>
                              <Text
                                style={tailwind.style(
                                  'text-sm font-inter-medium-24 text-gray-950',
                                )}>
                                {`#${order.code} · ${order.contact_name || '—'}`}
                              </Text>
                              <Text style={tailwind.style('text-xs text-gray-700')}>
                                {`${order.inbox_name} · ${order.agent_name || '—'}`}
                              </Text>
                            </>,
                            <View style={tailwind.style('items-end gap-1')}>
                              <Text style={tailwind.style('text-sm text-gray-950')}>
                                {formatBaht(order.total)}
                              </Text>
                              {order.status && (
                                <Text
                                  testID={`sales-order-status-${order.code}`}
                                  style={tailwind.style(
                                    'px-2 py-0.5 text-xs rounded-full overflow-hidden',
                                    ORDER_STATUS_STYLE[order.status],
                                  )}>
                                  {i18n.t(`ORDERS.STATUS.${order.status.toUpperCase()}`)}
                                </Text>
                              )}
                              <Text
                                style={tailwind.style(
                                  'px-2 py-0.5 text-xs rounded-full overflow-hidden',
                                  STATUS_STYLE[order.payment_status],
                                )}>
                                {i18n.t(`SALES.STATUS.${order.payment_status.toUpperCase()}`)}
                              </Text>
                            </View>,
                          )}
                        </Pressable>
                      ))}
                    </View>
                  </>
                )}
              </>
            )}
          </>
        )}
      </ScrollView>
    </FullScreenPage>
  );
};

export default SalesReportScreen;
