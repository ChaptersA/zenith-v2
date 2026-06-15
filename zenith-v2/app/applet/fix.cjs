const fs = require('fs');
let content = fs.readFileSync('/app/applet/src/components/AnalyticsView.tsx', 'utf8');
content = content.replace(/saved === null \? true : saved === 'true';/g, "saved === null ? false : saved === 'true';");
fs.writeFileSync('/app/applet/src/components/AnalyticsView.tsx', content);
