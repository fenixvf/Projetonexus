import { z } from 'zod';
import { insertUserSchema, insertRoomSchema, insertPlayerSchema, rooms, players, messages } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    register: {
      method: 'POST' as const,
      path: '/api/register',
      input: insertUserSchema,
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    login: {
      method: 'POST' as const,
      path: '/api/login',
      input: insertUserSchema,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: z.object({ message: z.string() }),
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/logout',
      responses: {
        200: z.void(),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/user',
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: z.null(),
      },
    },
  },
  rooms: {
    create: {
      method: 'POST' as const,
      path: '/api/rooms',
      input: z.object({}), // No input needed, generated on server
      responses: {
        201: z.custom<typeof rooms.$inferSelect>(),
      },
    },
    join: {
      method: 'POST' as const,
      path: '/api/rooms/join',
      input: z.object({ code: z.string() }),
      responses: {
        200: z.custom<typeof rooms.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/rooms/:id',
      responses: {
        200: z.object({
          room: z.custom<typeof rooms.$inferSelect>(),
          players: z.array(z.custom<typeof players.$inferSelect>()),
        }),
        404: errorSchemas.notFound,
      },
    },
    startGame: {
      method: 'POST' as const,
      path: '/api/rooms/:id/start',
      responses: {
        200: z.object({ message: z.string() }),
        400: z.object({ message: z.string() }),
      },
    },
    vote: {
      method: 'POST' as const,
      path: '/api/rooms/:id/vote',
      input: z.object({ targetId: z.number().nullable() }), // null for skip
      responses: {
        200: z.object({ message: z.string() }),
      },
    },
    action: { // Infected attack or special roles
      method: 'POST' as const,
      path: '/api/rooms/:id/action',
      input: z.object({ targetId: z.number(), action: z.enum(['attack', 'heal', 'scan']) }),
      responses: {
        200: z.object({ message: z.string() }),
      },
    },
  }
};

// Types for WebSocket messages
export const WS_EVENTS = {
  STATE_UPDATE: 'state_update', // Full room state
  CHAT_MESSAGE: 'chat_message',
  ERROR: 'error',
} as const;

export type GameState = {
  room: typeof rooms.$inferSelect;
  players: typeof players.$inferSelect[];
  messages: typeof messages.$inferSelect[];
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
