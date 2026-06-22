/**
 * One-time script to create the first admin account.
 * Usage: node scripts/create-admin.js <username> <password> <email>
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

async function main() {
  const [, , username, password, email] = process.argv;

  if (!username || !password || !email) {
    console.error('Usage: node scripts/create-admin.js <username> <password> <email>');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 12);

  try {
    await db.execute(
      'INSERT INTO admins (username, password_hash, email) VALUES (?, ?, ?)',
      [username, hash, email]
    );
    console.log(`✓ Admin account '${username}' created successfully.`);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      console.error('An admin with that username or email already exists.');
    } else {
      console.error('Error:', err.message);
    }
    process.exit(1);
  }

  process.exit(0);
}

main();
