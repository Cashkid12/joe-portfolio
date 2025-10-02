import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

async function testConnection() {
  console.log('🔧 Testing MongoDB connection...');
  
  const uri = process.env.MONGODB_URI;
  console.log('Connection URI:', uri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@')); // Hide credentials
  
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    
    console.log('✅ MongoDB Connected Successfully!');
    console.log('Database:', mongoose.connection.db.databaseName);
    console.log('Host:', mongoose.connection.host);
    
    // Test basic operations
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('Collections:', collections.map(c => c.name));
    
    await mongoose.connection.close();
    console.log('✅ All tests passed!');
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    
    if (error.name === 'MongoServerError') {
      console.log('🔍 This is a MongoDB server error - check your credentials');
    } else if (error.name === 'MongooseServerSelectionError') {
      console.log('🔍 This is a network/connection error - check your internet and IP whitelist');
    }
    
    process.exit(1);
  }
}

testConnection();