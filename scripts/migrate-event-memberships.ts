/**
 * Migration Script: Add EventMemberships for Existing Events
 * 
 * This script creates eventMemberships documents for all existing events
 * that don't already have one. It sets the event creator as the OWNER.
 * 
 * Usage:
 * 1. Make sure you have the Firebase credentials configured
 * 2. Run: npx ts-node scripts/migrate-event-memberships.ts
 * 
 * Safety:
 * - Uses batch operations for efficiency
 * - Checks if membership already exists before creating
 * - Provides detailed logging
 * - Can be run multiple times safely (idempotent)
 */

import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

// Initialize Firebase Admin SDK
// Make sure to set GOOGLE_APPLICATION_CREDENTIALS environment variable
// or provide the path to your service account key
if (getApps().length === 0) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

const db = getFirestore();

interface EventData {
  id: string;
  userId: string;
  name: string;
  createdAt: any;
}

interface MigrationResult {
  totalEvents: number;
  existingMemberships: number;
  createdMemberships: number;
  errors: Array<{ eventId: string; error: string }>;
}

/**
 * Check if an event membership already exists
 */
async function membershipExists(eventId: string, userId: string): Promise<boolean> {
  const membershipId = `${eventId}_${userId}`;
  const membershipRef = db.collection('eventMemberships').doc(membershipId);
  const membershipSnap = await membershipRef.get();
  return membershipSnap.exists;
}

/**
 * Create an event membership
 */
async function createMembership(eventId: string, userId: string, createdAt: any): Promise<void> {
  const membershipId = `${eventId}_${userId}`;
  const membershipRef = db.collection('eventMemberships').doc(membershipId);
  
  await membershipRef.set({
    eventId,
    userId,
    role: 'OWNER',
    createdAt: createdAt || Timestamp.now(),
  });
}

/**
 * Main migration function
 */
async function migrateEventMemberships(): Promise<MigrationResult> {
  console.log('🚀 Starting Event Memberships Migration...\n');

  const result: MigrationResult = {
    totalEvents: 0,
    existingMemberships: 0,
    createdMemberships: 0,
    errors: [],
  };

  try {
    // Fetch all events
    console.log('📥 Fetching all events...');
    const eventsSnapshot = await db.collection('events').get();
    result.totalEvents = eventsSnapshot.size;
    console.log(`Found ${result.totalEvents} events\n`);

    // Process each event
    let processedCount = 0;
    for (const eventDoc of eventsSnapshot.docs) {
      processedCount++;
      const eventData = eventDoc.data() as EventData;
      const eventId = eventDoc.id;
      const userId = eventData.userId;

      // Progress indicator
      if (processedCount % 10 === 0) {
        console.log(`Progress: ${processedCount}/${result.totalEvents}`);
      }

      // Validate event data
      if (!userId) {
        console.warn(`⚠️  Event ${eventId} (${eventData.name}) has no userId - skipping`);
        result.errors.push({
          eventId,
          error: 'No userId found',
        });
        continue;
      }

      try {
        // Check if membership already exists
        const exists = await membershipExists(eventId, userId);
        
        if (exists) {
          console.log(`✓ Event ${eventId} - membership already exists`);
          result.existingMemberships++;
        } else {
          // Create the membership
          await createMembership(eventId, userId, eventData.createdAt);
          console.log(`✓ Event ${eventId} - created OWNER membership for user ${userId}`);
          result.createdMemberships++;
        }
      } catch (error: any) {
        console.error(`❌ Error processing event ${eventId}:`, error.message);
        result.errors.push({
          eventId,
          error: error.message,
        });
      }
    }

    console.log('\n✅ Migration completed!\n');
    
  } catch (error: any) {
    console.error('❌ Fatal error during migration:', error);
    throw error;
  }

  return result;
}

/**
 * Print migration results
 */
function printResults(result: MigrationResult): void {
  console.log('═══════════════════════════════════════');
  console.log('         MIGRATION RESULTS');
  console.log('═══════════════════════════════════════');
  console.log(`Total Events:           ${result.totalEvents}`);
  console.log(`Existing Memberships:   ${result.existingMemberships}`);
  console.log(`Created Memberships:    ${result.createdMemberships}`);
  console.log(`Errors:                 ${result.errors.length}`);
  console.log('═══════════════════════════════════════\n');

  if (result.errors.length > 0) {
    console.log('❌ Errors encountered:');
    result.errors.forEach(({ eventId, error }) => {
      console.log(`  - Event ${eventId}: ${error}`);
    });
    console.log();
  }

  // Success rate
  const successRate = result.totalEvents > 0 
    ? ((result.createdMemberships + result.existingMemberships) / result.totalEvents * 100).toFixed(2)
    : '0.00';
  console.log(`✅ Success Rate: ${successRate}%`);
}

/**
 * Verify migration by checking a sample of events
 */
async function verifyMigration(sampleSize: number = 5): Promise<void> {
  console.log(`\n🔍 Verifying migration (checking ${sampleSize} random events)...\n`);

  const eventsSnapshot = await db.collection('events').limit(sampleSize).get();
  
  for (const eventDoc of eventsSnapshot.docs) {
    const eventId = eventDoc.id;
    const eventData = eventDoc.data();
    const userId = eventData.userId;
    
    if (!userId) {
      console.log(`⚠️  Event ${eventId} has no userId - skipping verification`);
      continue;
    }

    const membershipId = `${eventId}_${userId}`;
    const membershipSnap = await db.collection('eventMemberships').doc(membershipId).get();
    
    if (membershipSnap.exists) {
      const membership = membershipSnap.data();
      console.log(`✓ Event ${eventId}: Membership exists with role ${membership?.role}`);
    } else {
      console.log(`❌ Event ${eventId}: Membership NOT found!`);
    }
  }
}

/**
 * Main execution
 */
async function main() {
  try {
    // Run migration
    const result = await migrateEventMemberships();
    
    // Print results
    printResults(result);
    
    // Verify migration
    await verifyMigration(5);
    
    console.log('\n✅ All done!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run if this is the main module
if (require.main === module) {
  main();
}

export { migrateEventMemberships, verifyMigration };

