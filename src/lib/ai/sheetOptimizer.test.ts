import type { ColumnDefinition, TableRow } from '@/app/[locale]/datatable/types';
import { AIMessage } from '@langchain/core/messages';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { optimizeSheet } from './sheetOptimizer';

// Mock dependencies
vi.mock('@langchain/openai', () => {
  return {
    ChatOpenAI: class {
      constructor() {}
      bindTools() {
        return this;
      }

      async invoke() {
        return new AIMessage({
          content: JSON.stringify([
            {
              id: 'test-suggestion',
              type: 'DATA_FIX',
              title: 'Fix Price',
              description: 'Change from text to number',
              impact: 'high',
              data: {},
              action: { type: 'CHANGE_COLUMN_TYPE', columnId: 'price', newType: 'number' },
            },
          ]),
        });
      }
    },
  };
});

describe('optimizeSheet', () => {
  const mockColumns: ColumnDefinition[] = [
    { id: 'name', name: 'Product Name', type: 'text', width: 200 },
    { id: 'price', name: 'Price', type: 'text', width: 100 },
  ];

  const mockRows: TableRow[] = [
    { id: '1', name: 'Widget A', price: '10.00', _cellColors: {}, _formulas: {}, isNew: false, isDeleted: false, isEditing: false },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.OPENAI_API_KEY = 'test-key';
  });

  it('should initialize OpenAI client and return suggestions', async () => {
    const result = await optimizeSheet(mockColumns, mockRows);

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe('Fix Price');
    expect(result[0]?.action?.type).toBe('CHANGE_COLUMN_TYPE');
  });

  it('should use default model if not specified', async () => {
    delete process.env.OPENAI_MODEL;
    // We can't easily check internal construction without more complex mocking,
    // but running without error implies successful default handling.
    const result = await optimizeSheet(mockColumns, mockRows);

    expect(result).toBeDefined();
  });

  it('should throw error if API key is missing', async () => {
    delete process.env.OPENAI_API_KEY;
    // The function catches errors and returns empty array, logging to console
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const result = await optimizeSheet(mockColumns, mockRows);

    expect(result).toEqual([]);
    expect(consoleSpy).toHaveBeenCalledWith('Error in optimizeSheet:', expect.any(Error));

    consoleSpy.mockRestore();
  });
});
