import conversationFilterReducer, {
  setFilters,
  resetFilters,
  replaceFilters,
  selectFilters,
  defaultFilterState,
} from '../conversationFilterSlice';
import { RootState } from '@/store';

describe('conversationFilter reducer', () => {
  it('should return initial state', () => {
    expect(conversationFilterReducer(undefined, { type: '' })).toEqual({
      filters: defaultFilterState,
    });
  });

  describe('setFilters', () => {
    it('should update filter value for given key', () => {
      const initialState = {
        filters: defaultFilterState,
      };

      const nextState = conversationFilterReducer(
        initialState,
        setFilters({ key: 'status', value: 'resolved' }),
      );

      expect(nextState.filters.status).toBe('resolved');
      expect(nextState.filters.assignee_type).toBe(defaultFilterState.assignee_type);
      expect(nextState.filters.sort_by).toBe(defaultFilterState.sort_by);
      expect(nextState.filters.inbox_id).toBe(defaultFilterState.inbox_id);
    });
  });

  // SmartBiz: a channel chip changes the channel and drops a stray inbox in one step (one fetch).
  describe('replaceFilters', () => {
    it('replaces all filters at once', () => {
      const next = { ...defaultFilterState, channel: 'line', inbox_id: '0' };
      expect(
        conversationFilterReducer({ filters: defaultFilterState }, replaceFilters(next)).filters,
      ).toEqual(next);
    });
  });

  describe('resetFilters', () => {
    it('should reset filters to default state', () => {
      const modifiedState = {
        filters: {
          ...defaultFilterState,
          status: 'resolved',
          assignee_type: 'all',
        },
      };

      const nextState = conversationFilterReducer(modifiedState, resetFilters());

      expect(nextState.filters).toEqual(defaultFilterState);
    });
  });

  describe('selectFilters', () => {
    it('should return filters from state', () => {
      const mockState = {
        conversationFilter: {
          filters: defaultFilterState,
        },
      } as RootState;

      expect(selectFilters(mockState)).toEqual(defaultFilterState);
    });
  });
});
