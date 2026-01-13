import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Keep existing users table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const rooms = pgTable("rooms", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(), // 4-char room code
  hostId: integer("host_id").notNull(),
  status: text("status").notNull().default("waiting"), // waiting, day_discussion, day_voting, night, finished
  dayCount: integer("day_count").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow(),
});

export const players = pgTable("players", {
  id: serial("id").primaryKey(),
  roomId: integer("room_id").notNull(),
  userId: integer("user_id").notNull(), // Link to registered user
  username: text("username").notNull(), // Snapshot of username
  role: text("role"), // 'human', 'infected', 'doctor', 'scanner'
  isAlive: boolean("is_alive").default(true).notNull(),
  isReady: boolean("is_ready").default(false).notNull(),
  joinedAt: timestamp("joined_at").defaultNow(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  roomId: integer("room_id").notNull(),
  playerId: integer("player_id"), // Null if system message
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const votes = pgTable("votes", {
  id: serial("id").primaryKey(),
  roomId: integer("room_id").notNull(),
  day: integer("day").notNull(),
  voterId: integer("voter_id").notNull(),
  targetId: integer("target_id"), // Null means "skip vote"
});

// Relations
export const playersRelations = relations(players, ({ one }) => ({
  room: one(rooms, {
    fields: [players.roomId],
    references: [rooms.id],
  }),
  user: one(users, {
    fields: [players.userId],
    references: [users.id],
  }),
}));

export const roomsRelations = relations(rooms, ({ many }) => ({
  players: many(players),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  player: one(players, {
    fields: [messages.playerId],
    references: [players.id],
  }),
  room: one(rooms, {
    fields: [messages.roomId],
    references: [rooms.id],
  }),
}));

// Schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertRoomSchema = createInsertSchema(rooms).pick({
  hostId: true,
  code: true,
});

export const insertPlayerSchema = createInsertSchema(players).pick({
  roomId: true,
  userId: true,
  username: true,
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  roomId: true,
  playerId: true,
  content: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Room = typeof rooms.$inferSelect;
export type Player = typeof players.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Vote = typeof votes.$inferSelect;
