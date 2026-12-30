import {sqliteTable,integer,text} from 'drizzle-orm/sqlite-core'
export const wishes=sqliteTable('wishes',{
 id:integer('id').primaryKey({autoIncrement:true}),
 nick:text('nick').notNull(),
 wish:text('wish').notNull()
})
