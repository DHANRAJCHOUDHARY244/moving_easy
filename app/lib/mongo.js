import mongoose from 'mongoose'

const URI = process.env.MONGODB_URI || process.env.MONGO_URI

/** @type {{ conn: typeof mongoose | null, promise: Promise<typeof mongoose> | null }} */
const globalForMongo = globalThis

if (!globalForMongo.__meMongo) {
  globalForMongo.__meMongo = { conn: null, promise: null }
}

export async function connectMongo() {
  if (!URI) {
    throw new Error('MONGODB_URI (or MONGO_URI) is not set')
  }
  if (globalForMongo.__meMongo.conn) {
    return globalForMongo.__meMongo.conn
  }
  if (!globalForMongo.__meMongo.promise) {
    mongoose.set('strictQuery', true)
    globalForMongo.__meMongo.promise = mongoose.connect(URI, {
      bufferCommands: false,
      maxPoolSize: 10,
    })
  }
  globalForMongo.__meMongo.conn = await globalForMongo.__meMongo.promise
  return globalForMongo.__meMongo.conn
}

export function getConnection() {
  return mongoose.connection
}

export { mongoose }
