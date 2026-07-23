import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  email: text("email").notNull(),
  name: text("name"),
  plan: text("plan").notNull().default("free"),
  projectsCreated: integer("projects_created").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const projectTable = pgTable("projects", {
  id: serial("id").primaryKey(),
  projectId: text("project_id").notNull().unique(),
  name: text("name").notNull(),
  createdBy: text("created_by").notNull(),
  createdOn: timestamp("created_on").defaultNow(),
});

export const frameTable = pgTable("frames", {
  id: serial("id").primaryKey(),
  frameId: text("frame_id").notNull().unique(),
  projectId: text("project_id").notNull(),
  designCode: text("design_code"),
  createdOn: timestamp("created_on").defaultNow(),
});
