#!/usr/bin/env bun
/**
 * Production Setup Helper
 * Guides you through setting up production environment
 */

console.log('🏭 eBay Production Environment Setup\n');

// Check if .env.production.local exists and has credentials
const envFile = '.env.production.local';
const envContent = await Bun.file(envFile).text();

const hasClientId = envContent.includes('EBAY_API_CLIENT=') && !envContent.match(/EBAY_API_CLIENT=\s*$/m);
const hasClientSecret = envContent.includes('EBAY_API_SECRET=') && !envContent.match(/EBAY_API_SECRET=\s*$/m);
const hasDevId = envContent.includes('EBAY_DEV_ID=') && !envContent.match(/EBAY_DEV_ID=\s*$/m);

console.log('📋 Checking configuration...\n');

if (!hasClientId || !hasClientSecret || !hasDevId) {
  console.log('❌ Production credentials not configured yet.\n');
  console.log('📝 Follow these steps:\n');
  console.log('1. Enable your production keyset at:');
  console.log('   https://developer.ebay.com/my/keys\n');
  console.log('2. Click "apply for an exemption" on your production app\n');
  console.log('3. Once approved, get your credentials and add them to:');
  console.log(`   ${envFile}\n`);
  console.log('4. Run this script again to authenticate\n');
  console.log('📖 See PRODUCTION_SETUP.md for detailed instructions');
  process.exit(1);
}

console.log('✅ Production credentials found!\n');
console.log('🔐 Starting production authentication...\n');
console.log('⚠️  WARNING: This will use your REAL eBay account!');
console.log('   - Listings will be live on eBay');
console.log('   - Real buyers can purchase items');
console.log('   - Real payment processing\n');

// Ask for confirmation
console.log('Press Ctrl+C to cancel, or Enter to continue...');
await Bun.stdin.stream().getReader().read();

console.log('\n🚀 Launching production authentication...\n');

// Run auth script with production environment
const proc = Bun.spawn(['bun', 'run', 'src/scripts/auth.ts', 'production'], {
  stdout: 'inherit',
  stderr: 'inherit',
  env: {
    ...process.env,
    EBAY_ENV: 'production',
  },
});

await proc.exited;

console.log('\n🎉 Production authentication complete!');
console.log('\n📋 Next steps:');
console.log('   1. Create business policies:');
console.log('      EBAY_ENV=production bun run scripts/create-default-policies.ts');
console.log('   2. Test the connection:');
console.log('      EBAY_ENV=production bun run scripts/test-policies.ts');
