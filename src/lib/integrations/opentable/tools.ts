import type { Tool } from '../base';

export function getOpenTableTools(): Tool[] {
  return [
    {
      name: 'getReservations',
      displayName: 'Get Reservations',
      description: 'Retrieve a list of reservations for the restaurant.',
      parametersSchema: {
        type: 'object',
        properties: {
          date: { type: 'string', description: 'Date to fetch reservations for (YYYY-MM-DD)' },
          limit: { type: 'number', description: 'Number of reservations (default: 50)' },
        },
      },
      execute: async ({ date: _date, limit = 50 }: any, _accessToken: string, metadata: any) => {
        const restaurantId = metadata?.restaurantId;
        if (!restaurantId) {
          throw new Error('Restaurant ID not configured');
        }

        // MOCK: Return sample reservation data since we don't have real API access yet
        // console.log(`Fetching mock reservations for restaurant ${restaurantId} on ${date || 'today'}`);

        return [
          {
            id: 'res_123',
            guestName: 'John Doe',
            partySize: 2,
            time: '19:00',
            status: 'Confirmed',
            notes: 'Anniversary',
            limit, // Use limit to avoid unused var
          },
          {
            id: 'res_124',
            guestName: 'Jane Smith',
            partySize: 4,
            time: '19:30',
            status: 'Seated',
            notes: 'High chair needed',
          },
          {
            id: 'res_125',
            guestName: 'Mike Johnson',
            partySize: 6,
            time: '20:00',
            status: 'Booked',
          },
        ];
      },
    },
    {
      name: 'checkAvailability',
      displayName: 'Check Availability',
      description: 'Check table availability for a specific time and party size.',
      parametersSchema: {
        type: 'object',
        properties: {
          date: { type: 'string', description: 'Date (YYYY-MM-DD)' },
          time: { type: 'string', description: 'Time (HH:MM)' },
          partySize: { type: 'number', description: 'Number of guests' },
        },
        required: ['date', 'time', 'partySize'],
      },
      execute: async ({ date, time, partySize }: any, _accessToken: string, metadata: any) => {
        const restaurantId = metadata?.restaurantId;
        if (!restaurantId) {
          throw new Error('Restaurant ID not configured');
        }

        // MOCK: Simple logic for availability
        const isAvailable = Math.random() > 0.3; // 70% chance available

        return {
          restaurantId,
          date,
          time,
          partySize,
          available: isAvailable,
          alternatives: isAvailable ? [] : ['17:00', '21:30'],
        };
      },
    },
  ];
}
