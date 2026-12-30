const mongoose = require('../Experiment9/node_modules/mongoose');

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/studentDB';

async function main() {
  await mongoose.connect(uri);
  const database = mongoose.connection.db;
  const collection = database.collection('students');

  console.log(`Connected to database: ${database.databaseName}`);
  console.log(`Collection ready: ${collection.collectionName}`);

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error('MongoDB setup check failed:', error);
  process.exitCode = 1;
});
