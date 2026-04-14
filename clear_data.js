const fs = require('fs');
fs.writeFileSync('data.json', JSON.stringify({ seenPosts: [] }, null, 2));
console.log('data.json cleared.');
