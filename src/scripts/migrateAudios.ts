import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
// import cloudinary from '../config/cloudinary';
import audioModel from '../model/SermonModel';
import cloudinary from '../config/cloudinary2';

// Load .env from project root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const LOCAL_AUDIO_DIR =
  process.env.LOCAL_AUDIO_DIR ||
  path.resolve(__dirname, '../../Uploads/audio');

async function migrateAudios() {
  const MONGO =
    process.env.MONGOOSE_DB

  if (!MONGO) {
    console.error('❌ No Mongo URI found in .env (checked MONGO_URI, MONGODB_URI, DATABASE_URL)');
    process.exit(1);
  }

  console.log('📁 Local audio dir:', LOCAL_AUDIO_DIR);

  if (!fs.existsSync(LOCAL_AUDIO_DIR)) {
    console.error('❌ Local audio dir does not exist:', LOCAL_AUDIO_DIR);
    console.error('   Set LOCAL_AUDIO_DIR in .env or put files in Uploads/audio/');
    process.exit(1);
  }

  await mongoose.connect(MONGO);
  console.log('✅ Connected to MongoDB');

  const audios = await audioModel.find().sort({ createdAt: -1 });
  console.log(`📦 Found ${audios.length} audio records in DB\n`);

  let migrated = 0;
  let alreadyDone = 0;
  let missingFile = 0;
  let failed = 0;
  const missing: string[] = [];

  for (const aud of audios) {
    if (aud.audioUrl) {
      alreadyDone++;
      continue;
    }

    const filePath = path.join(LOCAL_AUDIO_DIR, aud.audio);

    if (!fs.existsSync(filePath)) {
      console.log(`⚠️  Missing local file: ${aud.title}`);
      console.log(`    Expected: ${filePath}\n`);
      missingFile++;
      missing.push(`${aud._id} | ${aud.title} | ${aud.audio}`);
      continue;
    }

    try {
      console.log(`⬆️  Uploading: ${aud.title}`);

      const result = await cloudinary.uploader.upload(filePath, {
        resource_type: 'video',
        folder: 'sermons/audio',
        public_id: aud._id.toString(),
        overwrite: true,
        eager: [{ bit_rate: '64k', format: 'mp3' }],
        eager_async: false,
      });

      aud.audioUrl = result.secure_url;
      aud.publicId = result.public_id;
      await aud.save();

      console.log(`✅ Done: ${aud.title}\n`);
      migrated++;
    } catch (err: any) {
        console.error(`❌ Failed: ${aud.title}`);
        console.error('   Full error:', err);
        console.error('   Message:', err?.message);
        console.error('   Response:', err?.response?.data || err?.error);
        failed++;
    }
  }

  console.log(`
══════════════════════════════════════
Migration complete
  ✅ Migrated:         ${migrated}
  ⏭️  Already done:     ${alreadyDone}
  ⚠️  Missing file:     ${missingFile}
  ❌ Failed:            ${failed}
  📊 Total in DB:       ${audios.length}
══════════════════════════════════════
`);

  if (missing.length > 0) {
    console.log('Missing files (need to be sourced from backups / YouTube / church):');
    missing.forEach((m) => console.log(`  - ${m}`));
    console.log('\nWrite these to a file for later re-migration:');
    fs.writeFileSync('missing-audios.txt', missing.join('\n'));
    console.log('  → missing-audios.txt');
  }

  await mongoose.disconnect();
  process.exit(0);
}

migrateAudios().catch((err) => {
  console.error('Migration crashed:', err);
  process.exit(1);
});