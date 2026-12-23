import {sqliteTable,text,integer,primaryKey} from 'drizzle-orm/sqlite-core'
export const events=sqliteTable('events',{owner:text().notNull(),id:text().notNull(),at:integer().notNull(),kind:integer().notNull(),stamp:integer().notNull()},t=>[primaryKey({columns:[t.owner,t.id]})])
export const fields=sqliteTable('fields',{owner:text().notNull(),kind:integer().notNull(),name:text().notNull(),normalized:text().notNull()},t=>[primaryKey({columns:[t.owner,t.kind]})])
export const plans=sqliteTable('plans',{owner:text().primaryKey(),config:text().notNull(),revision:integer().notNull()})
export const pairs=sqliteTable('pairs',{host:text().primaryKey(),code:text().unique().notNull(),guest:text().unique(),created:integer().notNull(),since:integer(),hostLive:integer().default(0).notNull(),guestLive:integer().default(0).notNull()})
