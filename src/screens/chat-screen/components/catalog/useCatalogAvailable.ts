import { useEffect, useState } from 'react';
import { useAppSelector } from '@/hooks';
import { selectCurrentUserAccountId } from '@/store/auth/authSelectors';
import { CatalogService } from '@/store/catalog/catalogService';

/** True when the account has the product catalog turned on. */
export const useCatalogAvailable = () => {
  const accountId = useAppSelector(selectCurrentUserAccountId);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    setAvailable(false);
    if (!accountId) return undefined;
    CatalogService.isAvailable(Number(accountId)).then(result => {
      if (active) setAvailable(result);
    });
    return () => {
      active = false;
    };
  }, [accountId]);

  return available;
};
