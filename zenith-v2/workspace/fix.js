const fs = require('fs');
let content = fs.readFileSync('src/components/AnalyticsView.tsx', 'utf8');
content = content.replace(/saved === null \? true : saved === 'true';/g, "saved === null ? false : saved === 'true';");
fs.writeFileSync('src/components/AnalyticsView.tsx', content);
