/**
 * AI Sheet Optimizer Service
 *
 * Analyzes sheet data to suggest improvements using LangGraph and Tools.
 */

import type { ColumnDefinition, OptimizationSuggestion, TableRow } from '@/app/[locale]/datatable/types';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { MessagesAnnotation, StateGraph } from '@langchain/langgraph';
import { ToolNode } from '@langchain/langgraph/prebuilt';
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
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    // Initialize Model with Tools
    const llm = new ChatGoogleGenerativeAI({
      model: 'gemini-2.0-flash', // Using 2.0 Flash for tool calling support
      apiKey: process.env.GEMINI_API_KEY,
      temperature: 0, // Zero temperature for precise tool usage
    }).bindTools(optimizerTools);

    // Prepare context
    // Limit data size
    const dataSample = rows.slice(0, 50).map((r) => {
      // Strip internal fields
      const { _cellColors, _formulas, isNew, isDeleted, isEditing, ...rest } = r as any;
      return rest;
    });

    const SYSTEM_PROMPT = `
      You are a Data Quality Expert. Analyze the spreadsheet data and suggest concrete improvements.
      
      You have access to TOOLS to perform calculations. 
      ALWAYS use the \`sum_values\` or \`calculate_expression\` tools when verifying potential arithmetic fixes.
      NEVER guess the result of a calculation.

      CURRENT COLUMNS:
      ${JSON.stringify(columns.map(c => ({ id: c.id, name: c.name, type: c.type })))}

      DATA SAMPLE:
      ${JSON.stringify(dataSample)}

      Analyze the data for these specific issues:
      1. **Wrong Column Types:** e.g., "Price" as "text" but containing numbers.
      2. **Missing Values:** Infer only if confident (>90%).
      3. **Formatting:** Standardize inconsistencies (e.g. "USD", "usd").
      4. **Arithmetic & Summation:** Identify cells containing:
         - Unbound arithmetic (e.g. "+10 +20", "5 * 4").
         - Lists of numbers (e.g. "10 20 30", "5, 10, 15").
         
         ACTION: 
         - First, CALL THE TOOL to calculate the result.
         - Then, suggest replacing the cell content with the calculated result.

      OUTPUT FORMAT:
      Your FINAL response must be a JSON ARRAY of suggestions. 
      Do NOT include markdown formatting (like \`\`\`json) in the final response.
      
      Schema:
      [
        {
          "id": "unique_id",
          "type": "COLUMN_TYPE" | "DATA_FIX" | "FORMATTING",
          "title": "Short Title",
          "description": "Explanation",
          "impact": "high" | "medium" | "low",
          "data": { "before": "...", "after": "...", "columnId": "...", "rowId": "...", "value": "..." },
          "action": { "type": "CHANGE_COLUMN_TYPE" | "UPDATE_CELL", "columnId": "...", "newType": "...", "rowId": "...", "value": "..." }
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

    const app = workflow.compile();

    // Invoke Graph
    const result = await app.invoke({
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
