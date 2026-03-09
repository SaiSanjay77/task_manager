const { Client } = require('pg');

async function migrate() {
  const c = new Client('postgresql://postgres:saisanjay@127.0.0.1:5432/taskflow');
  await c.connect();
  
  try {
    // Check current state - maybe MemberStatus_old exists from previous attempt
    // Drop the new type if it was partially created
    await c.query('DROP TYPE IF EXISTS "MemberStatus"').catch(() => {});
    
    // Drop the default
    await c.query('ALTER TABLE "WorkspaceMember" ALTER COLUMN "status" DROP DEFAULT').catch(() => {});
    
    // Change column to text temporarily
    await c.query('ALTER TABLE "WorkspaceMember" ALTER COLUMN "status" TYPE text');
    
    // Update values
    await c.query("UPDATE \"WorkspaceMember\" SET \"status\" = 'ACTIVE' WHERE \"status\" = 'ACCEPTED'");
    await c.query("UPDATE \"WorkspaceMember\" SET \"status\" = 'INVITED' WHERE \"status\" = 'PENDING'");
    
    // Drop old enum types
    await c.query('DROP TYPE IF EXISTS "MemberStatus_old"');
    await c.query('DROP TYPE IF EXISTS "MemberStatus"');
    
    // Create fresh enum
    await c.query("CREATE TYPE \"MemberStatus\" AS ENUM ('INVITED', 'ACTIVE')");
    
    // Convert column back
    await c.query('ALTER TABLE "WorkspaceMember" ALTER COLUMN "status" TYPE "MemberStatus" USING "status"::"MemberStatus"');
    
    // Set default
    await c.query('ALTER TABLE "WorkspaceMember" ALTER COLUMN "status" SET DEFAULT \'ACTIVE\'');
    
    console.log('Migration done successfully');
  } catch(e) {
    console.error('Migration error:', e.message);
  } finally {
    await c.end();
  }
}

migrate();
