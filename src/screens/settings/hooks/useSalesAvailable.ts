import { useEffect, useState } from 'react';
import { useAppSelector } from '@/hooks';
import { selectCurrentUserAccountId } from '@/store/auth/authSelectors';
import { SalesService } from '@/store/sales/salesService';

/** True when this user can see the account's sales report. */
export const useSalesAvailable = () => {
  const accountId = useAppSelector(selectCurrentUserAccountId);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    setAvailable(false);
    if (!accountId) return undefined;
    SalesService.isAvailable(Number(accountId)).then(result => {
      if (active) setAvailable(result);
    });
    return () => {
      active = false;
    };
  }, [accountId]);

  return available;
};
