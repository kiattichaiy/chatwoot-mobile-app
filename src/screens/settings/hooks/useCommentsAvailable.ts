import { useEffect, useState } from 'react';
import { useAppSelector } from '@/hooks';
import { selectCurrentUserAccountId } from '@/store/auth/authSelectors';
import { CommentService } from '@/store/comments/commentService';

/** True when this user can open the comments page (web mobile-comments.md §3). */
export const useCommentsAvailable = () => {
  const accountId = useAppSelector(selectCurrentUserAccountId);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    setAvailable(false);
    if (!accountId) return undefined;
    CommentService.isAvailable(Number(accountId)).then(result => {
      if (active) setAvailable(result);
    });
    return () => {
      active = false;
    };
  }, [accountId]);

  return available;
};
