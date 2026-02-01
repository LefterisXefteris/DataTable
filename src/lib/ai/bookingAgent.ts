import { SystemMessage } from '@langchain/core/messages';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { Annotation, MessagesAnnotation, StateGraph } from '@langchain/langgraph';
import { addBookingRow } from './tools/bookingTools';

// --- Types ---
export type BookingDetails = {
  time?: string;
  name?: string;
  contact?: string;
  pax?: number;
  allergies?: string;
};

// Define the state for our graph using Annotation.Root
export const BookingAnnotation = Annotation.Root({
  ...MessagesAnnotation.spec,
  bookingDetails: Annotation<BookingDetails>({
    reducer: (curr, next) => ({ ...curr, ...next }),
    default: () => ({}),
  }),
  missingFields: Annotation<string[]>({
    reducer: (curr, next) => next ?? curr ?? [],
    default: () => [],
  }),
  userId: Annotation<string>({
    reducer: (curr, next) => next ?? curr ?? '',
    default: () => '',
  }),
});

export type BookingState = typeof BookingAnnotation.State;

// Initialize the model
const model = new ChatGoogleGenerativeAI({
  model: 'gemini-2.0-flash',
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0.1, // Low temperature for factual extraction
});

// --- Prompts ---
const ANALYST_PROMPT = `You are a Booking Assistant Analyst.
Your job is to extract booking details from the conversation history.

Current Booking Details:
{current_details}

Extract new details from the last message.
If the user provides a number for people/pax, extract it as 'pax'.
If the user provides a time or date, extract 'time'.
If the user provides a name, extract 'name'.
If the user provides a phone number or email, extract 'contact'.
If the user mentions food restrictions, extract 'allergies'.

Return ONLY a JSON object with the *newly* extracted or updated fields.
Example: { "pax": 4, "time": "7pm" }
If nothing new is found, return {}`;

const RESPONSE_PROMPT = `You are a friendly and efficient Restaurant Booking Assistant.
Your goal is to collect booking details naturally, without being robotic or repetitive.

Current Details:
{current_details}

Missing Fields:
{missing_fields}

Instructions:
1. **Be Efficient**: If multiple fields are missing, ask for 2-3 of them in a single, natural sentence.
   - Bad: "What time?" (Then next message) "How many people?"
   - Good: "For how many people and at what time would you like to book?"
2. **Prioritize**: Focus on Time, Date, and Pax first. Name and Contact can come later.
3. **Conversational**: Use a warm, professional tone. Don't simply list missing fields.
4. **Confirmation**: Only say "CONFIRMED" when *all* fields (Time, Name, Pax, Contact) are present.
5. **Allergies**: You can ask for dietary restrictions as a final check, or group it with the confirmation step ("Any dietary requirements I should note before confirming?").

Example Flows:
- User: "Book table" -> Bot: "I'd love to help! For how many people and when?"
- User: "Tomorrow 8pm" -> Bot: "Great. Could I get your name and a contact number to secure that?"
`;

// --- Nodes ---

// 1. Analysis Node: Extracts data from the conversation
const analyzeMessage = async (state: BookingState) => {
  const { messages, bookingDetails } = state;
  const lastMessage = messages[messages.length - 1];

  if (!lastMessage) {
    return { bookingDetails, missingFields: [] };
  }

  const prompt = ANALYST_PROMPT.replace('{current_details}', JSON.stringify(bookingDetails, null, 2));

  // Rely on prompt instruction for JSON
  const response = await model.invoke([
    new SystemMessage(prompt),
    lastMessage,
  ]);

  let newDetails: BookingDetails = {};
  try {
    const text = typeof response.content === 'string' ? response.content : JSON.stringify(response.content);
    // Sanitize markdown code blocks if present
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    newDetails = JSON.parse(cleanText);
  } catch (e) {
    console.error('Failed to parse extraction JSON:', e);
  }

  // Merge and check missing fields
  const updatedDetails = { ...bookingDetails, ...newDetails };
  // Restore full requirements for production use
  // Note: 'allergies' is excluded from strict blocking requirements to allow flow to proceed.
  const requiredFields = ['time', 'name', 'contact', 'pax'];
  const missing = requiredFields.filter(field => !updatedDetails[field as keyof BookingDetails]);

  return {
    bookingDetails: newDetails, // Graph will merge due to reducer
    missingFields: missing,
  };
};

// 2. Logic/Tool Node: Actions (Save to DB)
const executeAction = async (state: BookingState) => {
  const { missingFields = [], bookingDetails, userId } = state;

  // If complete, save to DB
  if (missingFields.length === 0) {
    try {
      if (userId) {
        await addBookingRow(userId, bookingDetails);
      } else {
        console.error('UserId missing, cannot save booking');
      }
    } catch (error) {
      console.error('Failed to save booking:', error);
    }
  }
  return {};
};

// 3. Generator Node: Produces the final response to the user
const generateResponse = async (state: BookingState) => {
  const { bookingDetails, missingFields = [], messages } = state;

  const prompt = RESPONSE_PROMPT
    .replace('{current_details}', JSON.stringify(bookingDetails, null, 2))
    .replace('{missing_fields}', missingFields.join(', '));

  const conversation = [new SystemMessage(prompt), ...messages];

  const response = await model.invoke(conversation);

  return { messages: [response] };
};

// --- Graph Definition ---
export const createBookingGraph = () => {
  const workflow = new StateGraph(BookingAnnotation)
    .addNode('analyze', analyzeMessage)
    .addNode('execute', executeAction)
    .addNode('generate', generateResponse)

    .addEdge('__start__', 'analyze')
    .addEdge('analyze', 'execute')
    .addEdge('execute', 'generate');

  return workflow.compile();
};
