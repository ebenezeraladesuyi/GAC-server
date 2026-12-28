// src/scripts/deleteMissingAudios.ts
import dotenv from 'dotenv';
import path from 'path';
import mongoose from 'mongoose';
import fs from 'fs';
import audioModel from '../model/SermonModel';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function deleteMissing() {
  const MONGO =
    process.env.MONGOOSE_DB
  if (!MONGO) {
    console.error('❌ No Mongo URI in .env');
    process.exit(1);
  }

  await mongoose.connect(MONGO);
  console.log('✅ Connected to MongoDB');

  // Step 1: backup the records to a JSON file BEFORE deleting
  const missing = await audioModel.find({ audioUrl: { $exists: false } }).lean();
  fs.writeFileSync(
    'deleted-audios-backup.json',
    JSON.stringify(missing, null, 2)
  );
  console.log(`💾 Backed up ${missing.length} records → deleted-audios-backup.json`);

  // Step 2: confirm and delete
  const result = await audioModel.deleteMany({ audioUrl: { $exists: false } });
  console.log(`🗑️  Deleted ${result.deletedCount} records without audioUrl`);

  const remaining = await audioModel.countDocuments();
  console.log(`📊 Remaining records in DB: ${remaining}`);

  await mongoose.disconnect();
  process.exit(0);
}

deleteMissing().catch((err) => {
  console.error('Crashed:', err);
  process.exit(1);
});