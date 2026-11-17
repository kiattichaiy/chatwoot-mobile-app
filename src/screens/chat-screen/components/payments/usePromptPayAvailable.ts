import { useEffect, useState } from 'react';
import { useAppSelector } from '@/hooks';
import { selectCurrentUserAccountId } from '@/store/auth/authSelectors';
import { PaymentService } from '@/store/payments/paymentService';

/** True when the account has PromptPay payments turned on (checked once per account). */
export const usePromptPayAvailable = (conversationId?: number) => {
  const accountId = useAppSelector(selectCurrentUserAccountId);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    setAvailable(false);
    if (!accountId || !conversationId) return undefined;
    PaymentService.isAvailable(Number(accountId), conversationId).then(result => {
      if (active) setAvailable(result);
    });
    return () => {
      active = false;
    };
  }, [accountId, conversationId]);

  return available;
};
