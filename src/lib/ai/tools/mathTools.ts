/**
 * Math Tools
 *
 * Tools for performing arithmetic calculations for the AI.
 */
import { tool } from '@langchain/core/tools';
import { z } from 'zod';

export const sumValues = tool(
  (input) => {
    const { values } = input;
    const sum = values.reduce((acc, curr) => acc + curr, 0);
    return JSON.stringify({ result: sum });
  },
  {
    name: 'sum_values',
    description: 'Calculates the sum of a list of numbers.',
    schema: z.object({
      values: z.array(z.number()).describe('List of numbers to sum'),
    }),
  },
);

export const calculateExpression = tool(
  (input) => {
    const { expression } = input;
    try {
      // Safe evaluation of simple arithmetic
      // Removing any non-math characters for safety
      const sanitized = expression.replace(/[^0-9+\-*/(). ]/g, '');
      // eslint-disable-next-line no-new-func
      const result = new Function(`return ${sanitized}`)();
      return JSON.stringify({ result });
    } catch {
      return JSON.stringify({ error: 'Invalid expression' });
    }
  },
  {
    name: 'calculate_expression',
    description: 'Evaluates a mathematical expression string (e.g. "10 + 20 * 5").',
    schema: z.object({
      expression: z.string().describe('The arithmetic expression to evaluate'),
    }),
  },
);

export const optimizerTools = [sumValues, calculateExpression];
