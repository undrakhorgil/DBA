import { readFileSync } from 'fs';
import { join } from 'path';
import { query } from '../lib/db';

async function migrate() {
  try {
    console.log('Running database migrations...');
    
    const schemaPath = join(__dirname, 'schema.sql');
    const schema = readFileSync(schemaPath, 'utf-8');
    
    // Split by semicolons and execute each statement
    // Oracle uses / to separate PL/SQL blocks
    const statements = schema
      .split(/;\s*\n\s*\/|;/)
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));
    
    for (const statement of statements) {
      try {
        // Skip empty statements and comments
        if (!statement.trim() || statement.trim().startsWith('--')) {
          continue;
        }
        
        await query(statement);
        console.log('Executed:', statement.substring(0, 50) + '...');
      } catch (error: any) {
        // Ignore "already exists" errors
        const errorMsg = error.message || '';
        if (!errorMsg.includes('ORA-00955') && 
            !errorMsg.includes('ORA-00942') &&
            !errorMsg.includes('already exists') && 
            !errorMsg.includes('duplicate')) {
          console.error('Migration error:', errorMsg);
          console.error('Statement:', statement.substring(0, 100));
          // Don't throw for some common Oracle errors
          if (!errorMsg.includes('ORA-01418') && !errorMsg.includes('ORA-01442')) {
            throw error;
          }
        }
      }
    }
    
    console.log('Migrations completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  migrate()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

export default migrate;
