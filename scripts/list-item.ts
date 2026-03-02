#!/usr/bin/env bun
/**
 * list-item.ts — Full eBay listing pipeline (Vision-powered)
 *
 * Takes a folder of photos and creates a live eBay listing:
 * 1. Convert HEIC→JPG
 * 2. Analyze photos with Groq Llama 4 Scout (vision) to identify product
 * 3. Upload to Cloudflare R2
 * 4. Research pricing via eBay Browse API
 * 5. Create inventory item → offer → publish
 *
 * Usage:
 *   bun run scripts/list-item.ts <photo-folder> [options]
 *
 * Options:
 *   --price <amount>     Override auto-pricing (e.g., --price 49.99)
 *   --title <text>       Override auto-generated title
 *   --condition <code>   eBay condition code (default: auto-detected)
 *   --category <id>      eBay category ID (auto-detected if omitted)
 *   --dry-run            Preview listing without publishing
 */

import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { EbayClient } from '../src/lib/ebay-client';
import type { EbayConfig, ItemSummary } from '../src/types/ebay';
import { readFileSync, readdirSync, existsSync } from 'fs';
import { resolve, dirname, basename, join } from 'path';
import { execSync } from 'child_process';
import { parseArgs } from 'util';

// --- Load env vars ---

const PROJECT_ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');

function loadEnvFile(filePath: string) {
  if (!existsSync(filePath)) return;
  for (const line of readFileSync(filePath, 'utf-8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx);
    const val = trimmed.slice(eqIdx + 1);
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile(resolve(PROJECT_ROOT, '.env.production.local'));
loadEnvFile(resolve(PROJECT_ROOT, '.env.local'));

// --- Constants ---

const POLICIES = {
  fulfillment: '318955549021',
  payment: '292747358021',
  return: '318955372021',
};

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct';

// Fallback category detection keywords
const CATEGORY_KEYWORDS: Record<string, { id: string; name: string }> = {
  'sneaker':      { id: '15709', name: "Men's Athletic Shoes" },
  'sneakers':     { id: '15709', name: "Men's Athletic Shoes" },
  'shoe':         { id: '15709', name: "Men's Athletic Shoes" },
  'shoes':        { id: '15709', name: "Men's Athletic Shoes" },
  'jordan':       { id: '15709', name: "Men's Athletic Shoes" },
  'dunk':         { id: '15709', name: "Men's Athletic Shoes" },
  'air max':      { id: '15709', name: "Men's Athletic Shoes" },
  'yeezy':        { id: '15709', name: "Men's Athletic Shoes" },
  '550':          { id: '15709', name: "Men's Athletic Shoes" },
  '530':          { id: '15709', name: "Men's Athletic Shoes" },
  'jacket':       { id: '57988', name: "Men's Coats, Jackets & Vests" },
  'coat':         { id: '57988', name: "Men's Coats, Jackets & Vests" },
  'bomber':       { id: '57988', name: "Men's Coats, Jackets & Vests" },
  'fleece':       { id: '57988', name: "Men's Coats, Jackets & Vests" },
  'hoodie':       { id: '57988', name: "Men's Coats, Jackets & Vests" },
  'parka':        { id: '57988', name: "Men's Coats, Jackets & Vests" },
  'vest':         { id: '57988', name: "Men's Coats, Jackets & Vests" },
  'windbreaker':  { id: '57988', name: "Men's Coats, Jackets & Vests" },
  'shirt':        { id: '185101', name: "Men's Casual Shirts" },
  'polo':         { id: '185101', name: "Men's Casual Shirts" },
  'tee':          { id: '185101', name: "Men's T-Shirts" },
  'pants':        { id: '57989', name: "Men's Pants" },
  'jeans':        { id: '11483', name: "Men's Jeans" },
  'shorts':       { id: '15689', name: "Men's Shorts" },
};

// --- Helpers ---

function log(msg: string) {
  console.error(msg);
}

// --- Vision Analysis (Groq Llama 4 Scout) ---

interface VisionAnalysis {
  brand: string;
  model: string;
  colorway: string;
  size: string;
  condition: string;
  conditionCode: string;
  categoryId: string;
  categoryName: string;
  title: string;
  searchQuery: string;
  description: string;
  flaws: string[];
  aspects: Record<string, string[]>;
}

async function analyzeWithVision(imagePaths: string[]): Promise<VisionAnalysis | null> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    log('   GROQ_API_KEY not set, skipping vision analysis');
    return null;
  }

  // Send up to 3 images for analysis (first, middle, last for best coverage)
  const indices = [0];
  if (imagePaths.length > 2) indices.push(Math.floor(imagePaths.length / 2));
  if (imagePaths.length > 1) indices.push(imagePaths.length - 1);

  const imageContent = indices.map(i => {
    const data = readFileSync(imagePaths[i]);
    const base64 = Buffer.from(data).toString('base64');
    const ext = imagePaths[i].toLowerCase().endsWith('.png') ? 'png' : 'jpeg';
    return {
      type: 'image_url' as const,
      image_url: { url: `data:image/${ext};base64,${base64}` },
    };
  });

  const prompt = `You are an expert eBay seller analyzing product photos to create a listing.

Look at these product photos carefully and identify:
1. Brand (exact brand name)
2. Model/product name (be specific — include style numbers if visible)
3. Colorway/color description
4. Size (look for size tags in photos)
5. Condition (NEW_WITH_TAGS, NEW_WITHOUT_TAGS, USED_EXCELLENT, USED_GOOD, USED_ACCEPTABLE)
6. Any flaws visible
7. eBay category ID (common ones: 15709=Men's Athletic Shoes, 57988=Men's Coats/Jackets, 185101=Men's Shirts, 57989=Men's Pants, 11450=Clothing general)
8. SEO-optimized title (EXACTLY 80 characters or less, include Brand Model Colorway Size Condition)
9. A search query to find similar items on eBay (brand + model + key details)

Respond ONLY with valid JSON, no markdown or extra text:
{
  "brand": "Nike",
  "model": "Air Jordan 1 High OG",
  "colorway": "Chicago",
  "size": "10",
  "condition": "Pre-owned, excellent condition with minor creasing",
  "conditionCode": "USED_EXCELLENT",
  "categoryId": "15709",
  "categoryName": "Men's Athletic Shoes",
  "title": "Nike Air Jordan 1 High OG Chicago Men's Size 10 Pre-Owned Excellent Red White",
  "searchQuery": "Nike Air Jordan 1 Chicago size 10",
  "description": "Authentic Nike Air Jordan 1 High OG in the iconic Chicago colorway. Size 10 men's. Pre-owned in excellent condition with minor creasing on the toebox. Comes without original box. All photos show the actual item you will receive.",
  "flaws": ["Minor toebox creasing"],
  "aspects": {
    "Brand": ["Nike"],
    "Model": ["Air Jordan 1"],
    "US Shoe Size": ["10"],
    "Color": ["Red", "White", "Black"],
    "Department": ["Men"],
    "Type": ["Athletic Shoes"],
    "Style": ["Sneakers"]
  }
}`;

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              ...imageContent,
            ],
          },
        ],
        temperature: 0.3,
        max_tokens: 1024,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      log(`   Vision API error (${response.status}): ${err}`);
      return null;
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      log('   Vision API returned empty response');
      return null;
    }

    // Parse JSON from response (handle potential markdown wrapping)
    const jsonStr = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const analysis: VisionAnalysis = JSON.parse(jsonStr);

    // Validate required fields
    if (!analysis.brand && !analysis.model) {
      log('   Vision analysis incomplete — no brand or model detected');
      return null;
    }

    return analysis;
  } catch (e: any) {
    log(`   Vision analysis failed: ${e.message}`);
    return null;
  }
}

// --- Fallback: folder name parsing ---

function parseFolderName(folderPath: string): Partial<VisionAnalysis> {
  const name = basename(folderPath).toLowerCase();
  const parts = name.split(/[-_ ]+/).filter(Boolean);
  const fullText = parts.join(' ');

  const knownBrands = [
    'nike', 'jordan', 'adidas', 'new balance', 'puma', 'reebok', 'converse',
    'vans', 'asics', 'under armour', 'champion', 'ralph lauren', 'polo',
    'tommy hilfiger', 'tommy', 'stussy', 'supreme', 'palace', 'carhartt',
    'north face', 'patagonia', 'columbia', 'levis', 'gucci', 'balenciaga', 'yeezy',
  ];

  let brand = '';
  let brandLen = 0;
  for (const b of knownBrands) {
    const bParts = b.split(' ');
    const joined = parts.slice(0, bParts.length).join(' ');
    if (joined === b && bParts.length > brandLen) {
      brand = b.split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
      brandLen = bParts.length;
    }
  }
  if (!brand && parts[0] === 'nb') { brand = 'New Balance'; brandLen = 1; }
  if (brand === 'Tommy') brand = 'Tommy Hilfiger';

  let size = '';
  const sizeMatch = fullText.match(/size[- ]?(\d+\.?\d*)/i) || fullText.match(/(\d+\.?\d*)[- ]?us/i);
  if (sizeMatch) size = sizeMatch[1];
  if (!size) {
    const lm = fullText.match(/\b(small|medium|large|xs|xl|xxl)\b/i);
    if (lm) {
      const map: Record<string, string> = { xs: 'XS', small: 'S', medium: 'M', large: 'L', xl: 'XL', xxl: 'XXL' };
      size = map[lm[1].toLowerCase()] || lm[1].toUpperCase();
    }
  }

  const conditionWords: Record<string, string> = {
    new: 'NEW_WITH_TAGS', nwt: 'NEW_WITH_TAGS', excellent: 'USED_EXCELLENT',
    mint: 'USED_EXCELLENT', good: 'USED_GOOD', worn: 'USED_GOOD', fair: 'USED_ACCEPTABLE',
  };
  let conditionCode = 'USED_GOOD';
  for (const [kw, code] of Object.entries(conditionWords)) {
    if (parts.includes(kw)) { conditionCode = code; break; }
  }

  const colorWords = ['red', 'blue', 'green', 'black', 'white', 'grey', 'gray', 'navy', 'brown', 'pink', 'purple', 'orange', 'yellow'];
  const colors = colorWords.filter(c => parts.includes(c));

  const modelParts = parts.filter((p, i) => {
    if (i < brandLen) return false;
    if (['size', 'us', 'mens', 'womens', 'no', 'box', ...colorWords, ...Object.keys(conditionWords)].includes(p)) return false;
    if (/^\d+\.?\d*[d]?$/i.test(p)) return false;
    return true;
  });

  // Detect category from keywords
  let categoryId = '11450';
  let categoryName = 'Clothing, Shoes & Accessories';
  for (const [kw, cat] of Object.entries(CATEGORY_KEYWORDS)) {
    if (fullText.includes(kw)) { categoryId = cat.id; categoryName = cat.name; break; }
  }

  const model = modelParts.join(' ');
  const searchQuery = [brand, model].filter(Boolean).join(' ');

  return {
    brand,
    model,
    colorway: colors.map(c => c[0].toUpperCase() + c.slice(1)).join(', '),
    size,
    conditionCode,
    categoryId,
    categoryName,
    searchQuery,
    aspects: {
      ...(brand ? { Brand: [brand] } : {}),
      Department: ['Men'],
      ...(size ? (categoryId === '15709' ? { 'US Shoe Size': [size] } : { Size: [size] }) : {}),
      ...(colors.length > 0 ? { Color: colors.map(c => c[0].toUpperCase() + c.slice(1)) } : {}),
    },
  };
}

// --- Pipeline helpers ---

function calculatePrice(comps: ItemSummary[], manualPrice?: number): number {
  if (manualPrice && manualPrice > 0) return manualPrice;
  if (!comps || comps.length === 0) return 29.99;

  const prices = comps
    .map(c => parseFloat(c.price?.value || '0'))
    .filter(p => p > 0)
    .sort((a, b) => a - b);

  if (prices.length === 0) return 29.99;

  const lo = Math.floor(prices.length * 0.2);
  const hi = Math.ceil(prices.length * 0.8);
  const trimmed = prices.slice(lo, hi);
  const pool = trimmed.length > 0 ? trimmed : prices;
  const avg = pool.reduce((a, b) => a + b, 0) / pool.length;
  return Math.round(avg * 0.9 * 100) / 100;
}

function generateSku(analysis: Partial<VisionAnalysis>): string {
  const slug = [analysis.brand, analysis.model]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 20);
  const ts = Date.now().toString(36);
  return `${slug}-${ts}`;
}

function buildDescription(analysis: VisionAnalysis): string {
  const flawsHtml = analysis.flaws && analysis.flaws.length > 0
    ? `\n<h3>Condition Notes</h3>\n<ul>\n${analysis.flaws.map(f => `  <li>${f}</li>`).join('\n')}\n</ul>`
    : '';

  return `
<h2>${analysis.title}</h2>

<p><strong>Brand:</strong> ${analysis.brand}</p>
<p><strong>Size:</strong> ${analysis.size || 'See photos'}</p>
<p><strong>Color:</strong> ${analysis.colorway || 'See photos'}</p>
<p><strong>Condition:</strong> ${analysis.condition || 'Pre-owned'}</p>

<h3>Details</h3>
<p>${analysis.description || `Authentic ${analysis.brand} item. Please review all photos for condition details.`}</p>
${flawsHtml}
<h3>Shipping</h3>
<ul>
  <li>FREE USPS Ground Advantage shipping</li>
  <li>Ships within 1 business day</li>
  <li>Carefully packaged for safe delivery</li>
</ul>

<p>From a smoke-free, pet-free home.</p>
  `.trim();
}

// --- Pipeline Steps ---

async function convertHeicToJpg(dir: string): Promise<number> {
  let converted = 0;
  for (const file of readdirSync(dir)) {
    if (!/\.heic$/i.test(file)) continue;
    const input = join(dir, file);
    const output = join(dir, file.replace(/\.heic$/i, '.jpg'));
    try {
      execSync(`sips -s format jpeg "${input}" --out "${output}"`, { stdio: 'pipe' });
      converted++;
      log(`   Converted: ${file} → ${basename(output)}`);
    } catch (e: any) {
      log(`   Failed to convert ${file}: ${e.message}`);
    }
  }
  return converted;
}

async function uploadToR2(dir: string, prefix: string): Promise<string[]> {
  const s3 = new S3Client({
    region: 'auto',
    endpoint: process.env.R2_ENDPOINT!,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  });

  const files = readdirSync(dir)
    .filter(f => /\.(jpg|jpeg|png)$/i.test(f))
    .sort();

  const urls: string[] = [];
  for (const file of files) {
    const key = `${prefix}/${file}`;
    const body = readFileSync(join(dir, file));
    await s3.send(new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key: key,
      Body: body,
      ContentType: file.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg',
    }));
    const url = `${process.env.R2_PUBLIC_URL}/${key}`;
    urls.push(url);
    log(`   Uploaded: ${file}`);
  }
  return urls;
}

async function researchPricing(
  client: EbayClient,
  firstImagePath: string,
  searchQuery: string,
): Promise<ItemSummary[]> {
  const allComps: ItemSummary[] = [];

  if (firstImagePath && existsSync(firstImagePath)) {
    try {
      const base64 = Buffer.from(readFileSync(firstImagePath)).toString('base64');
      const res = await client.searchByImage(base64, undefined, 10);
      const items = res?.itemSummaries || [];
      allComps.push(...items);
      log(`   Image search: ${items.length} results`);
    } catch (e: any) {
      log(`   Image search skipped: ${e.message}`);
    }
  }

  if (searchQuery) {
    try {
      const res = await client.searchByKeyword(searchQuery, undefined, undefined, 20);
      const items = res?.itemSummaries || [];
      allComps.push(...items);
      log(`   Keyword search "${searchQuery}": ${items.length} results`);
    } catch (e: any) {
      log(`   Keyword search skipped: ${e.message}`);
    }
  }

  return allComps;
}

// --- Main ---

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      price: { type: 'string' },
      title: { type: 'string' },
      condition: { type: 'string' },
      category: { type: 'string' },
      'dry-run': { type: 'boolean', default: false },
    },
  });

  const photoDir = positionals[0];
  if (!photoDir) {
    console.error('Usage: list-item.ts <photo-folder> [--price X] [--title "..."] [--condition CODE] [--category ID] [--dry-run]');
    process.exit(1);
  }

  const resolvedDir = resolve(photoDir);
  if (!existsSync(resolvedDir)) {
    console.error(`Error: Directory not found: ${resolvedDir}`);
    process.exit(1);
  }

  log('=== eBay Auto-Listing Pipeline ===');
  log(`Folder: ${resolvedDir}`);
  log('');

  // Step 1: Convert HEIC → JPG
  log('1. Converting HEIC files...');
  const converted = await convertHeicToJpg(resolvedDir);
  log(`   Converted ${converted} file(s)`);
  log('');

  // Get sorted image paths
  const imagePaths = readdirSync(resolvedDir)
    .filter(f => /\.(jpg|jpeg|png)$/i.test(f))
    .sort()
    .map(f => join(resolvedDir, f));

  if (imagePaths.length === 0) {
    console.error('Error: No photos found (.jpg, .jpeg, .png)');
    process.exit(1);
  }

  // Step 2: Vision analysis with Groq Llama 4 Scout
  log('2. Analyzing photos with Llama 4 Scout...');
  let analysis = await analyzeWithVision(imagePaths);

  if (analysis) {
    log(`   Brand: ${analysis.brand}`);
    log(`   Model: ${analysis.model}`);
    log(`   Colorway: ${analysis.colorway}`);
    log(`   Size: ${analysis.size || '(not visible)'}`);
    log(`   Condition: ${analysis.conditionCode}`);
    log(`   Category: ${analysis.categoryId} (${analysis.categoryName})`);
    log(`   Title: ${analysis.title}`);
    if (analysis.flaws?.length) log(`   Flaws: ${analysis.flaws.join(', ')}`);
  } else {
    log('   Vision unavailable, falling back to folder name parsing...');
    const fallback = parseFolderName(resolvedDir);
    // Build a minimal VisionAnalysis from folder name parsing
    const brand = fallback.brand || 'Unknown';
    const model = fallback.model || basename(resolvedDir);
    analysis = {
      brand,
      model,
      colorway: fallback.colorway || '',
      size: fallback.size || '',
      condition: fallback.conditionCode?.startsWith('NEW') ? 'New' : 'Pre-owned',
      conditionCode: fallback.conditionCode || 'USED_GOOD',
      categoryId: fallback.categoryId || '11450',
      categoryName: fallback.categoryName || 'Clothing, Shoes & Accessories',
      title: `${brand} ${model} Men's Pre-Owned`.slice(0, 80),
      searchQuery: fallback.searchQuery || `${brand} ${model}`,
      description: `Authentic ${brand} item. Please review all photos for condition details.`,
      flaws: [],
      aspects: fallback.aspects || { Department: ['Men'] },
    };
    log(`   Fallback — Brand: ${analysis.brand}, Model: ${analysis.model}`);
  }
  log('');

  // Apply CLI overrides
  if (values.title) analysis.title = values.title;
  if (values.condition) analysis.conditionCode = values.condition;
  if (values.category) {
    analysis.categoryId = values.category;
    analysis.categoryName = 'Custom';
  }

  // Step 3: Upload to R2
  log('3. Uploading photos to R2...');
  const sku = generateSku(analysis);
  const imageUrls = await uploadToR2(resolvedDir, sku);
  log(`   ${imageUrls.length} photo(s) uploaded`);
  log('');

  // Step 4: Research pricing
  log('4. Researching pricing on eBay...');
  const ebayConfig: EbayConfig = {
    clientId: process.env.EBAY_API_CLIENT!,
    clientSecret: process.env.EBAY_API_SECRET!,
    refreshToken: process.env.EBAY_REFRESH_TOKEN!,
    environment: (process.env.EBAY_ENV as 'production' | 'sandbox') || 'production',
  };
  const client = new EbayClient(ebayConfig);
  const comps = await researchPricing(client, imagePaths[0], analysis.searchQuery);
  log(`   ${comps.length} comparable(s) found`);
  log('');

  // Step 5: Calculate price
  const manualPrice = values.price ? parseFloat(values.price) : undefined;
  const price = calculatePrice(comps, manualPrice);
  log(`5. Price: $${price.toFixed(2)}${manualPrice ? ' (manual override)' : comps.length > 0 ? ` (from ${comps.length} comps)` : ' (default — no comps found)'}`);
  log('');

  // Build full description
  const description = buildDescription(analysis);

  // Dry run
  if (values['dry-run']) {
    const result = {
      sku,
      title: analysis.title,
      price: price.toFixed(2),
      condition: analysis.conditionCode,
      category: { id: analysis.categoryId, name: analysis.categoryName },
      aspects: analysis.aspects,
      flaws: analysis.flaws,
      imageUrls,
      compsFound: comps.length,
      searchQuery: analysis.searchQuery,
    };
    console.log(JSON.stringify(result, null, 2));
    log('\n[DRY RUN] Listing NOT created.');
    return;
  }

  // Step 6: Create inventory item
  log('6. Creating inventory item...');
  await client.createInventoryItem(sku, {
    availability: { shipToLocationAvailability: { quantity: 1 } },
    condition: analysis.conditionCode,
    product: {
      title: analysis.title,
      description,
      aspects: analysis.aspects,
      imageUrls,
    },
  } as any);
  log(`   SKU: ${sku}`);
  log('');

  // Step 7: Create offer
  log('7. Creating offer...');
  const { offerId } = await client.createOffer({
    sku,
    marketplaceId: 'EBAY_US',
    format: 'FIXED_PRICE',
    availableQuantity: 1,
    categoryId: analysis.categoryId,
    listingPolicies: {
      fulfillmentPolicyId: POLICIES.fulfillment,
      paymentPolicyId: POLICIES.payment,
      returnPolicyId: POLICIES.return,
    },
    pricingSummary: {
      price: { value: price.toFixed(2), currency: 'USD' },
    },
    merchantLocationKey: 'brooklyn-home',
  } as any);
  log(`   Offer: ${offerId}`);
  log('');

  // Step 8: Publish
  log('8. Publishing...');
  const { listingId } = await client.publishOffer(offerId);
  const listingUrl = `https://www.ebay.com/itm/${listingId}`;
  log(`   LIVE: ${listingUrl}`);
  log('');

  // Output JSON to stdout
  console.log(JSON.stringify({
    sku,
    title: analysis.title,
    price: price.toFixed(2),
    listingId,
    listingUrl,
    imageUrls,
    category: { id: analysis.categoryId, name: analysis.categoryName },
    condition: analysis.conditionCode,
    compsFound: comps.length,
  }, null, 2));
}

main().catch((err) => {
  console.error(`\nError: ${err.message}`);
  process.exit(1);
});
