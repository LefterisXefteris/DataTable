export type Transaction = {
  id: string;
  userId: string;
  amount: number;
  date: string;
  category: string;
};

export type UserStats = {
  userId: string;
  totalAmount: number;
  averageAmount: number;
  mostFrequentCategory: string;
};

/**
 * CHALLENGE: Optimize this function!
 *
 * This function processes a list of transactions to calculate statistics for each user.
 * Currently, it has a high time complexity due to nested loops and inefficient lookups.
 *
 * Goal: Reduce the complexity from O(N^2) or worse to O(N).
 * Hint: Use Maps or Objects to pre-aggregate data.
 */
export function processTransactions(transactions: Transaction[]): UserStats[] {
  const userMap = new Map<string, { total: number; count: number; categories: Record<string, number> }>();

  // Single pass through transactions: O(N)
  for (const t of transactions) {
    let userData = userMap.get(t.userId);
    if (!userData) {
      userData = { total: 0, count: 0, categories: {} };
      userMap.set(t.userId, userData);
    }

    userData.total += t.amount;
    userData.count += 1;
    userData.categories[t.category] = (userData.categories[t.category] || 0) + 1;
  }

  // Convert map to array: O(U * C) where U is users and C is categories (bounded by small constant)
  const stats: UserStats[] = [];
  for (const [userId, data] of userMap) {
    let mostFrequentCategory = '';
    let maxCount = 0;

    for (const [cat, count] of Object.entries(data.categories)) {
      if (count > maxCount) {
        maxCount = count;
        mostFrequentCategory = cat;
      }
    }

    stats.push({
      userId,
      totalAmount: data.total,
      averageAmount: data.total / data.count,
      mostFrequentCategory,
    });
  }

  return stats;
}

// Helper to generate fake data for testing
export function generateMockData(count: number): Transaction[] {
  const data: Transaction[] = [];
  for (let i = 0; i < count; i++) {
    data.push({
      id: `t_${i}`,
      userId: `user_${Math.floor(Math.random() * (count / 10))}`, // 10% of count as users
      amount: Math.floor(Math.random() * 1000),
      date: new Date().toISOString(),
      category: ['food', 'transport', 'entertainment', 'utilities', 'shopping'][Math.floor(Math.random() * 5)]!,
    });
  }
  return data;
}

// Run this to test performance
// You can use: tsx src/lib/challenges/optimization.ts (if tsx is installed)
// Or just import and run in a useEffect somewhere to see console logs.
if (require.main === module) {
  const count = 10000;
  console.warn(`Generating ${count} transactions...`);
  const data = generateMockData(count);

  // eslint-disable-next-line no-console
  console.time('processTransactions');
  const result = processTransactions(data);
  // eslint-disable-next-line no-console
  console.timeEnd('processTransactions');

  console.warn(`Processed stats for ${result.length} users.`);
}
