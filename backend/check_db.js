const db = require('./db');

console.log('=== DATABASE CHECK ===');

try {
  // Check records count
  const recordCount = db.prepare('SELECT COUNT(*) as count FROM records').get();
  console.log('Records in database:', recordCount.count);

  // Check users count
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
  console.log('Users in database:', userCount.count);

  // Get sample records
  const records = db.prepare('SELECT r.id, r.data, u.email as owner_email FROM records r JOIN users u ON r.owner_id = u.id').all();
  console.log('\nSample records:');
  records.forEach(record => {
    console.log(`ID: ${record.id}, Owner: ${record.owner_email}, Data: ${record.data}`);
  });

  // Test search logic
  console.log('\n=== TESTING SEARCH LOGIC ===');
  const query = 'Rahul';
  console.log(`Searching for: "${query}"`);

  const filteredRecords = records.filter(record => {
    try {
      console.log(`Processing record ID ${record.id}: ${record.data}`);
      const parsed = JSON.parse(record.data);
      const searchData = parsed.data || parsed;
      const searchString = JSON.stringify(searchData).toLowerCase();
      const found = searchString.includes(query.toLowerCase());
      console.log(`  Match found: ${found}`);
      return found;
    } catch (e) {
      console.log(`  JSON parse error: ${e.message}`);
      return record.data.toLowerCase().includes(query.toLowerCase());
    }
  });

  console.log(`\nSearch results: ${filteredRecords.length} matches`);
  filteredRecords.forEach(record => {
    console.log(`  - Record ID ${record.id} by ${record.owner_email}`);
  });

} catch (error) {
  console.error('Database check failed:', error);
}

db.close();
