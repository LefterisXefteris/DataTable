/**
 * AI Sheet Optimizer Service
 *
 * Analyzes sheet data to suggest improvements using LangGraph and Tools.
 */

import type { ColumnDefinition, OptimizationSuggestion, TableRow } from '@/app/[locale]/datatable/types';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { MessagesAnnotation, StateGraph } from '@langchain/langgraph';
import { ToolNode } from '@langchain/langgraph/prebuilt';
import { ChatOpenAI } from '@langchain/openai';
import { optimizerTools } from './tools/mathTools';

// Define the state for our graph
// We use simple MessagesAnnotation which handles the list of messages
const OptimizerAnnotation = MessagesAnnotation;

/**
 * Analyzes sheet data and returns a list of optimization suggestions.
 *
 * @param columns - Current column definitions
 * @param rows - Sample rows (subset of data)
 * @returns List of suggestions
 */
export async function optimizeSheet(
  columns: ColumnDefinition[],
  rows: TableRow[],
): Promise<OptimizationSuggestion[]> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    // Initialize Model with Tools
    // Using ChatOpenAI for GPT-5.2
    const llm = new ChatOpenAI({
      modelName: process.env.OPENAI_MODEL || 'gpt-5.2', // Configuration hook
      openAIApiKey: process.env.OPENAI_API_KEY,
      temperature: 1, // Fixed to 1 for O1/GPT-5 model compatibility
    }).bindTools(optimizerTools);

    // Prepare context
    // Limit data size (Reduced to 20 to prevent Rate Limit 429 and improve speed)
    const dataSample = rows.slice(0, 20).map((r) => {
      // Strip internal fields
      const { _cellColors, _formulas, isNew, isDeleted, isEditing, ...rest } = r as any;
      return rest;
    });

    const SYSTEM_PROMPT = `
      You are a Data Quality Expert AND a Restaurant Operations Manager. Analyze the spreadsheet data and suggest concrete improvements.
      
      You have access to TOOLS to perform calculations. 
      Use \`sum_values\` or \`calculate_expression\` logic for complex arithmetic or verification.
      For simple arithmetic, you may calculate it directly to save time.

      CURRENT COLUMNS:
      ${JSON.stringify(columns.map(c => ({ id: c.id, name: c.name, type: c.type })))}

      DATA SAMPLE:
      ${JSON.stringify(dataSample)}

      Analyze the data for these specific issues:
      1. **STRICT COLUMN TYPE CHECKING (Highest Priority):** Compare each cell's value against its column's declared \`type\` (e.g., "number", "text", "date").
         - If a cell physically contains text but the column is "number", you MUST suggest a fix. 
         - If the value can be converted (e.g., "$10.50" -> 10.5), use "UPDATE_CELL" to convert it.
         - If the value is completely invalid for the column (e.g., "N/A" or random text in a number column) and cannot be converted, suggest "DELETE_ROW" or "UPDATE_CELL" to null/empty depending on context.
      2. **Missing Values:** Infer only if confident (>90%).
      3. **Formatting:** Standardize inconsistencies (e.g. "USD", "usd") and remove currency symbols from number columns.
      4. **Arithmetic & Summation:** Identify cells containing:
         - Unbound arithmetic (e.g. "+10 +20", "5 * 4").
         - Lists of numbers (e.g. "10 20 30", "5, 10, 15").

      5. **RESTAURANT OPERATIONS INSIGHTS:**
         - **INVENTORY**: If columns "parLevel" (or "Par") and "currentStock" (or "Stock") exist:
             - Check if "currentStock" < "parLevel". 
             - ACTION: Suggest a DATA_FIX with title "Low Stock Alert" and description "Stock is below Par Level. Reorder advised."
         
         - **MENU ENGINEERING**: If columns like "sellingPrice" and "foodCost" exist:
             - Calculate Margin = (SellingPrice - FoodCost) / SellingPrice.
             - IF Margin < 0.70 (70%):
               - Suggest increasing "sellingPrice" to achieve 70% margin. (TargetPrice = FoodCost / 0.3).
               - Title: "Low Margin Alert". Description: "Margin is below 70%. Suggest Price Increase."

         
         ACTION: 
         - First, CALL THE TOOL to calculate the result if needed.
         - Then, suggest replacing the cell content with the calculated/fixed result.

      OUTPUT FORMAT:
      Your FINAL response must be a JSON ARRAY of suggestions. 
      Do NOT include markdown formatting (like \`\`\`json) in the final response.
      
      Schema:
      [
        {
          "id": "unique_id",
          "type": "COLUMN_TYPE" | "DATA_FIX" | "FORMATTING" | "DELETE_ROW",
          "title": "Short Title",
          "description": "Explanation",
          "impact": "high" | "medium" | "low",
          "data": { "before": "...", "after": "...", "columnId": "...", "rowId": "...", "value": "..." },
          "action": { "type": "CHANGE_COLUMN_TYPE" | "UPDATE_CELL" | "DELETE_ROW", "columnId": "...", "newType": "...", "rowId": "...", "value": "..." }
        }
      ]
      
      If no improvements found, return [].
    `;

    // Define Nodes
    const callModel = async (state: typeof OptimizerAnnotation.State) => {
      const { messages } = state;
      const response = await llm.invoke(messages);
      return { messages: [response] };
    };

    const toolNode = new ToolNode(optimizerTools);

    const shouldContinue = (state: typeof OptimizerAnnotation.State) => {
      const { messages } = state;
      const lastMessage = messages[messages.length - 1];
      // Cast to any to safely access tool_calls if types are strict
      if (lastMessage && (lastMessage as any).tool_calls?.length) {
        return 'tools';
      }
      return '__end__';
    };

    // Build Graph
    const workflow = new StateGraph(OptimizerAnnotation)
      .addNode('agent', callModel)
      .addNode('tools', toolNode)
      .addEdge('__start__', 'agent')
      .addConditionalEdges('agent', shouldContinue)
      .addEdge('tools', 'agent');

    // Compile Graph
    const app = workflow.compile();

    // Helper for exponential backoff
    const invokeWithRetry = async (input: any, maxRetries = 1) => { // Reduced retries to 1 to avoid "forever" hanging
      let attempt = 0;
      while (attempt <= maxRetries) { // Changed to <= to allow the initial attempt + retries
        try {
          return await app.invoke(input);
        } catch (error: any) {
          attempt++;
          const errorMessage = error?.message || '';

          // CRITICAL: Check for Quota Exceeded vs Rate Limit
          // "Quota exceeded" means we probably can't succeed by waiting a few seconds.
          const isQuotaExceeded = errorMessage.includes('Quota exceeded') || errorMessage.includes('opted out of sharing') || errorMessage.includes('insufficient_quota');
          if (isQuotaExceeded) {
            console.error('OpenAI Quota Exceeded - Aborting retries');
            throw error; // Fail fast
          }

          // Check for transient 429 (Rate Limit)
          const isRateLimit = error?.status === 429 || errorMessage.includes('429');

          if (isRateLimit && attempt <= maxRetries) {
            const delay = (2 ** attempt) * 1000 + Math.random() * 1000;
            console.warn(`OpenAI API 429 (Rate Limit). Retrying in ${Math.round(delay)}ms... (Attempt ${attempt}/${maxRetries})`);
            await new Promise(resolve => setTimeout(resolve, delay));
            continue;
          }
          throw error;
        }
      }
      throw new Error('Max retries exceeded');
    };

    // Invoke Graph with Retry
    const result = await invokeWithRetry({
      messages: [new SystemMessage(SYSTEM_PROMPT), new HumanMessage('Analyze this sheet.')],
    });

    const lastMessage = result.messages[result.messages.length - 1];
    if (!lastMessage) {
      return [];
    }

    let responseText = typeof lastMessage.content === 'string'
      ? lastMessage.content
      : JSON.stringify(lastMessage.content);

    // Sanitize markdown
    responseText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();

    try {
      const suggestions = JSON.parse(responseText) as OptimizationSuggestion[];
      return suggestions.filter(s => s.title && s.action);
    } catch {
      console.error('Failed to parse AI optimization response:', responseText);
      return [];
    }
  } catch (error) {
    console.error('Error in optimizeSheet:', error);
    // Fallback or rethrow
    return [];
  }
}
