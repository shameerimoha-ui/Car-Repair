import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp, jsonb } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const repairOrdersTable = pgTable('repair_orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull(),
  clientSerialNumber: text('client_serial_number'),
  createdAt: text('created_at').notNull(),
  expectedDeliveryDate: text('expected_delivery_date'),
  ownerName: text('owner_name').notNull(),
  ownerPhone: text('owner_phone').notNull(),
  ownerIdNumber: text('owner_id_number'),
  carMake: text('car_make').notNull(),
  carModel: text('car_model').notNull(),
  carYear: integer('car_year').notNull(),
  plateNumber: text('plate_number').notNull(),
  chassisNumber: text('chassis_number'),
  transmissionType: text('transmission_type').notNull(),
  problemDescription: text('problem_description'),
  servicesRequested: text('services_requested').notNull(),
  assignedTechnician: text('assigned_technician'),
  status: text('status').notNull(),
  totalEstimatedCost: integer('total_estimated_cost').notNull(),
  discount: integer('discount').default(0),
  payments: jsonb('payments').default([]),
  notes: text('notes'),
  userId: integer('user_id').references(() => users.id),
});

export const usersRelations = relations(users, ({ many }) => ({
  repairOrders: many(repairOrdersTable),
}));

export const repairOrdersRelations = relations(repairOrdersTable, ({ one }) => ({
  author: one(users, {
    fields: [repairOrdersTable.userId],
    references: [users.id],
  }),
}));
