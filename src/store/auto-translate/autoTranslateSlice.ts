// SmartBiz: auto-translate of customer messages (custom/docs/specs/mobile-chat-parity.md §3.7). Kept for the
// app session only (not persisted): each message is asked for once, and a 403 stops it until the next launch.
import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';

import i18n from '@/i18n';
import type { Message } from '@/types';
import {
  autoTranslateEnabled,
  idsToTranslate,
  languageCode,
  usesGoogle,
} from '@/utils/autoTranslate';
import { showToast } from '@/utils/toastUtils';
import { AutoTranslateService } from './autoTranslateService';

type AutoTranslateState = {
  accountId: number | null;
  enabled: boolean;
  stopped: boolean;
  errorShown: boolean;
  attempted: Record<number, boolean>;
  pending: Record<number, boolean>;
};

const initialState: AutoTranslateState = {
  accountId: null,
  enabled: false,
  stopped: false,
  errorShown: false,
  attempted: {},
  pending: {},
};

type RootSlice = { autoTranslate: AutoTranslateState };

export const agentLanguage = () => languageCode(i18n.locale || 'en');

export const loadAutoTranslate = createAsyncThunk<{ accountId: number; enabled: boolean }, number>(
  'autoTranslate/load',
  async accountId => {
    try {
      const account = await AutoTranslateService.fetchAccount();
      const googleConnected = usesGoogle(account)
        ? await AutoTranslateService.googleConnected()
        : false;
      return { accountId, enabled: autoTranslateEnabled(account, googleConnected) };
    } catch {
      return { accountId, enabled: false };
    }
  },
);

export const autoTranslateMessages = createAsyncThunk<
  void,
  { conversationId: number; messages: Message[] },
  { state: RootSlice }
>('autoTranslate/request', async ({ conversationId, messages }, { dispatch, getState }) => {
  const { enabled, stopped, attempted } = getState().autoTranslate;
  if (!enabled || stopped) return;

  for (const ids of idsToTranslate(messages, agentLanguage(), attempted)) {
    dispatch(requested(ids));
    try {
      await AutoTranslateService.request(conversationId, ids);
    } catch (error) {
      const response = (error as { response?: { status?: number; data?: { error?: string } } })
        .response;
      dispatch(failed(ids));
      if (response?.status === 403) {
        dispatch(stop());
        return;
      }
      if (!getState().autoTranslate.errorShown) {
        dispatch(errorShown());
        showToast({
          message: response?.data?.error || i18n.t('CONVERSATION.AUTO_TRANSLATE.ERROR'),
        });
      }
    }
  }
});

const autoTranslateSlice = createSlice({
  name: 'autoTranslate',
  initialState,
  reducers: {
    requested: (state, { payload }: PayloadAction<number[]>) => {
      payload.forEach(id => {
        state.attempted[id] = true;
        state.pending[id] = true;
      });
    },
    failed: (state, { payload }: PayloadAction<number[]>) => {
      payload.forEach(id => {
        delete state.pending[id];
      });
    },
    stop: state => {
      state.stopped = true;
      state.pending = {};
    },
    errorShown: state => {
      state.errorShown = true;
    },
  },
  extraReducers: builder => {
    builder.addCase(loadAutoTranslate.fulfilled, (state, { payload }) => {
      // Another account starts over; the same account keeps what it already asked for.
      if (state.accountId !== payload.accountId) return { ...initialState, ...payload };
      state.enabled = payload.enabled;
      return undefined;
    });
  },
});

const { requested, failed, stop, errorShown } = autoTranslateSlice.actions;

export const selectAutoTranslateEnabled = (state: RootSlice) =>
  state.autoTranslate.enabled && !state.autoTranslate.stopped;
export const selectTranslationPending = (state: RootSlice, messageId: number) =>
  !!state.autoTranslate.pending[messageId];

export default autoTranslateSlice.reducer;
