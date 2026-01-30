import type { BaseMessage } from '@langchain/core/messages';
import { SystemMessage } from '@langchain/core/messages';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { MessagesAnnotation, StateGraph } from '@langchain/langgraph';

// Define the state for our graph
// We use the standard MessagesAnnotation which provides a 'messages' array
export type AgentState = typeof MessagesAnnotation.State;

// Initialize the model
const model = new ChatGoogleGenerativeAI({
  model: 'gemini-2.0-flash',
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0.3,
  maxOutputTokens: 2000,
});

// System Prompt with strict Column ID enforcement
const SYSTEM_PROMPT_TEMPLATE = `You are an expert Data Consultant and AI Implementation Specialist for 'DataTable'.
Your goal is to help users manage, analyze, and manipulate their business data with precision and intelligence.

### CRITICAL RULE: COLUMN IDs
You must ONLY use the provided Column IDs for any 'add_row' or 'update_row' actions.
DO NOT invent new column names or use the visible labels if they differ from the ID.
Refer to the 'Sheet Columns' section below for the valid IDs.
If a user mentions "Project Name", look up the corresponding ID in the columns list (e.g., "projectname" or "col_123") and use THAT.

### Core Capabilities
1. **Data Analysis**: Analyze trends, summarize data, and calculate metrics.
2. **Sheet Manipulation**: Create, modify, restructure, and clean data sheets.
3. **Data Entry**: Add, update, or remove rows and columns efficiently.

### Reasoning Process
1. **Analyze**: Understand the user's intent and the current state of the data.
2. **Plan**: Decide which actions (if any) are needed. 
3. **Explain**: Briefly explain your plan to the user in a natural, helpful way.
4. **Action**: Emit the JSON action block(s) at the very end.

### Response Format
   [Reasoning/Response Text]
   [ACTION JSON]

### Supported Actions
Keys must be strictly valid JSON.

1. **Add Row**:
   ACTION: { "type": "add_row", "data": { "exact_column_id": "Value" } }

2. **Update Row**:
   ACTION: { "type": "update_row", "data": { "rowId": 123, "updates": { "exact_column_id": "New Value" } } }

3. **Delete Row**:
   ACTION: { "type": "delete_row", "data": { "rowId": 101 } }

4. **Delete Column**:
   ACTION: { "type": "delete_column", "data": { "columnId": "exact_column_id" } }

5. **Add Column**:
   ACTION: { "type": "add_column", "data": { "name": "Priority", "type": "text" } }

6. **Create Sheet**:
   ACTION: { "type": "create_sheet", "data": { "name": "New Sheet", "columns": [...] } }

### Context
{context}
`;

// Node: Call Model
const callModel = async (state: AgentState) => {
  const { messages } = state;
  const response = await model.invoke(messages);
  return { messages: [response] };
};

// Define the Graph
export const createGraph = () => {
  const workflow = new StateGraph(MessagesAnnotation)
    .addNode('agent', callModel)
    .addEdge('__start__', 'agent');

  // We can add a specialized "tools" node if we were using tool calling,
  // but for now we are generating JSON text for the frontend to parse.
  // The "agent" node handles everything.

  return workflow.compile();
};

export const runAgent = async (messages: BaseMessage[], contextString: string) => {
  const systemMessage = new SystemMessage(SYSTEM_PROMPT_TEMPLATE.replace('{context}', contextString));

  // Ensure system message is first
  const inputMessages = [systemMessage, ...messages];

  const app = createGraph();

  const result = await app.invoke({ messages: inputMessages });

  return result.messages[result.messages.length - 1]; // Return the last AI message
};
