// "Request payment (PromptPay)" sheet: amount + note, then the server sends the QR
// into the conversation (SmartBiz web custom/docs/specs/promptpay-payments.md §7).
import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTailwind } from '@/theme/useTailwind';
import { useRefsContext } from '@/context';
import { Button } from '@/components-next';
import { Sheet } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { showToast } from '@/utils/toastUtils';
import { PaymentService, isValidAmount } from '@/store/payments/paymentService';

type PaymentRequestSheetProps = { conversationId: number };

export const PaymentRequestSheet = ({ conversationId }: PaymentRequestSheetProps) => {
  const tailwind = useTailwind();
  const { bottom } = useSafeAreaInsets();
  const { paymentRequestSheetRef } = useRefsContext();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [focused, setFocused] = useState<'amount' | 'note' | null>(null);
  const [isSending, setIsSending] = useState(false);

  const showAmountError = amount.length > 0 && !isValidAmount(amount);

  const reset = () => {
    setAmount('');
    setNote('');
    setFocused(null);
    setIsSending(false);
  };

  const send = async () => {
    if (!isValidAmount(amount) || isSending) return;
    setIsSending(true);
    const result = await PaymentService.createRequest(conversationId, amount, note);
    setIsSending(false);
    if (result.ok) {
      showToast({ message: i18n.t('PAYMENTS.SENT') });
      paymentRequestSheetRef.current?.dismiss();
    } else {
      showToast({ message: result.error || i18n.t('PAYMENTS.ERROR') });
    }
  };

  const inputStyle = (field: 'amount' | 'note') =>
    tailwind.style(
      'px-3 py-2.5 rounded-[10px] border text-base font-inter-420-20 text-gray-950',
      focused === field ? 'border-blue-700' : 'border-blackA-A4',
    );

  return (
    <Sheet ref={paymentRequestSheetRef} autoSize onDismiss={reset}>
      <View style={tailwind.style('px-4 pt-2', `pb-[${bottom + 16}px]`)}>
        <Text style={tailwind.style('text-lg font-inter-semibold-20 text-gray-950')}>
          {i18n.t('PAYMENTS.TITLE')}
        </Text>
        <Text style={tailwind.style('mt-1 mb-4 text-sm font-inter-normal-20 text-gray-700')}>
          {i18n.t('PAYMENTS.DESCRIPTION')}
        </Text>

        <Text style={tailwind.style('mb-1.5 text-sm font-inter-medium-24 text-gray-950')}>
          {i18n.t('PAYMENTS.AMOUNT')}
        </Text>
        <TextInput
          testID="payment-amount"
          value={amount}
          onChangeText={setAmount}
          onFocus={() => setFocused('amount')}
          onBlur={() => setFocused(null)}
          keyboardType="decimal-pad"
          placeholder={i18n.t('PAYMENTS.AMOUNT_PLACEHOLDER')}
          placeholderTextColor={tailwind.color('text-gray-500')}
          style={inputStyle('amount')}
        />
        <View style={tailwind.style('min-h-[28px] pt-1')}>
          {showAmountError && (
            <Text style={tailwind.style('text-xs font-inter-normal-20 text-ruby-800')}>
              {i18n.t('PAYMENTS.AMOUNT_INVALID')}
            </Text>
          )}
        </View>

        <Text style={tailwind.style('mb-1.5 text-sm font-inter-medium-24 text-gray-950')}>
          {i18n.t('PAYMENTS.NOTE')}
        </Text>
        <TextInput
          testID="payment-note"
          value={note}
          onChangeText={setNote}
          onFocus={() => setFocused('note')}
          onBlur={() => setFocused(null)}
          maxLength={255}
          placeholder={i18n.t('PAYMENTS.NOTE_PLACEHOLDER')}
          placeholderTextColor={tailwind.color('text-gray-500')}
          style={inputStyle('note')}
        />

        <View style={tailwind.style('mt-5')}>
          <Button
            text={isSending ? i18n.t('PAYMENTS.SENDING') : i18n.t('PAYMENTS.SEND')}
            disabled={!isValidAmount(amount) || isSending}
            handlePress={send}
          />
        </View>
      </View>
    </Sheet>
  );
};
