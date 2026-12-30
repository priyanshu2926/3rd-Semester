const mongoose = require('../Experiment9/node_modules/mongoose');

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/studentDB';

async function main() {
  await mongoose.connect(uri);
  const students = mongoose.connection.db.collection('students');

  await students.deleteMany({});
  const seedStudents = [
    { name: 'Aarav Sharma', age: 18, course: 'B.Tech CSE' },
    { name: 'Aditi Patel', age: 21, course: 'BCA' },
    { name: 'Rohan Verma', age: 23, course: 'B.Tech ECE' },
    { name: 'Sneha Gupta', age: 19, course: 'B.Sc IT' },
    { name: 'Karan Singh', age: 22, course: 'BCA' }
  ];

  const inserted = await students.insertMany(seedStudents);
  console.log(`Inserted ${inserted.insertedCount} students`);

  const olderStudents = await students.find({ age: { $gt: 20 } }).toArray();
  console.log('Students older than 20:', olderStudents);

  const updateResult = await students.updateOne(
    { name: 'Aarav Sharma' },
    { $set: { age: 20 } }
  );
  console.log(`Updated ${updateResult.modifiedCount} student using $set`);

  const deleteResult = await students.deleteOne({ name: 'Sneha Gupta' });
  console.log(`Deleted ${deleteResult.deletedCount} student`);

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error('Experiment 8 failed:', error);
  process.exitCode = 1;
});
