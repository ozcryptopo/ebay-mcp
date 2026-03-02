#!/usr/bin/env bun
/**
 * batch-list-items.ts — Batch eBay listing pipeline
 *
 * Uploads photos to R2, researches pricing, and creates live eBay listings
 * for all 19 items from the March 2026 photo session.
 *
 * Usage:
 *   bun run scripts/batch-list-items.ts [--dry-run] [--item N]
 */

import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { EbayClient } from '../src/lib/ebay-client';
import type { EbayConfig, ItemSummary } from '../src/types/ebay';
import { readFileSync, readdirSync, existsSync } from 'fs';
import { resolve, dirname, basename, join } from 'path';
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
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    process.env[key] = val;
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

const ITEMS_DIR = resolve(PROJECT_ROOT, 'items');

// --- Item Definitions ---
interface ItemDef {
  folder: string;
  sku: string;
  title: string;
  description: string;
  condition: string;
  conditionDescription: string;
  categoryId: string;
  searchQuery: string;
  aspects: Record<string, string[]>;
  priceOverride?: number;
}

const ITEMS: ItemDef[] = [
  {
    folder: '01-polo-rl-sailboat-shirt',
    sku: 'polo-rl-sailboat-shirt-l',
    title: 'Polo Ralph Lauren Sailboat Regatta Camp Shirt Mens L Nautical Print Button Up',
    description: `<h2>Polo Ralph Lauren Sailboat Print Camp Shirt</h2>
<p><strong>Size:</strong> Men's Large</p>
<p><strong>Color:</strong> White with Multicolor Sailboat/Regatta Print</p>
<p><strong>Condition:</strong> Pre-owned, excellent condition</p>
<h3>Details</h3>
<p>Classic Polo Ralph Lauren short sleeve camp collar shirt with iconic sailboat/regatta all-over print. Features bold red, blue, green, and yellow nautical graphics with "RL" and "93" numbering on white base. Button front, relaxed fit. Perfect for summer.</p>
<h3>Condition Notes</h3>
<ul><li>Excellent pre-owned condition</li><li>Light wrinkling from storage</li><li>No stains, holes, or damage</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_EXCELLENT',
    conditionDescription: 'Pre-owned in excellent condition. Light wrinkling from storage. No stains, holes, or damage.',
    categoryId: '185101',
    searchQuery: 'Polo Ralph Lauren sailboat regatta camp shirt mens L',
    aspects: { Brand: ['Polo Ralph Lauren'], Size: ['L'], Department: ['Men'], Type: ['Camp Shirt'], Color: ['White', 'Blue', 'Red'], Pattern: ['Novelty Print'], 'Sleeve Length': ['Short Sleeve'], Material: ['Cotton'] },
  },
  {
    folder: '02a-nb-sns-track-jacket',
    sku: 'nb-sns-track-jacket-l-nwt',
    title: 'New Balance x SNS Track Jacket MJ11600 Snakeskin Blue Black Mens L NWT Collab',
    description: `<h2>New Balance x Sneakersnstuff Track Jacket</h2>
<p><strong>Size:</strong> Men's Large</p>
<p><strong>Color:</strong> Blue/Black Snakeskin Print</p>
<p><strong>Condition:</strong> New With Tags</p>
<h3>Details</h3>
<p>New Balance x SNS (Sneakersnstuff) collaboration track jacket in a striking blue/black snakeskin print. Art. MJ11600. Features full zip front, elastic cuffs and hem, and NB x SNS co-branding. New with tags, never worn.</p>
<p><em>Matching track pants available separately — see our other listings.</em></p>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'NEW_WITH_TAGS',
    conditionDescription: 'Brand new with original tags attached. Never worn.',
    categoryId: '57988',
    searchQuery: 'New Balance SNS sneakersnstuff track jacket MJ11600',
    aspects: { Brand: ['New Balance'], Size: ['L'], Department: ['Men'], Type: ['Track Jacket'], Color: ['Blue', 'Black'], Pattern: ['Animal Print'], 'Closure Type': ['Full Zip'], Material: ['Nylon'] },
  },
  {
    folder: '02b-nb-sns-track-pants',
    sku: 'nb-sns-track-pants-l',
    title: 'New Balance x SNS Track Pants Snakeskin Blue Black Mens L Sneakersnstuff Collab',
    description: `<h2>New Balance x Sneakersnstuff Track Pants</h2>
<p><strong>Size:</strong> Men's Large</p>
<p><strong>Color:</strong> Blue/Black Snakeskin Print</p>
<p><strong>Condition:</strong> Pre-owned, like new</p>
<h3>Details</h3>
<p>New Balance x SNS (Sneakersnstuff) collaboration track pants in matching blue/black snakeskin print. Elastic waistband with drawstring, elastic ankle cuffs, NB x SNS co-branding. Made in Turkey.</p>
<p><em>Matching track jacket available separately — see our other listings.</em></p>
<h3>Condition Notes</h3>
<ul><li>Like new condition, tags removed</li><li>No stains, holes, or wear</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_EXCELLENT',
    conditionDescription: 'Pre-owned in like-new condition. Tags removed but never worn outside. No flaws.',
    categoryId: '185100',
    searchQuery: 'New Balance SNS sneakersnstuff track pants',
    aspects: { Brand: ['New Balance'], Size: ['L'], Department: ['Men'], Type: ['Track Pants'], Color: ['Blue', 'Black'], Pattern: ['Animal Print'], Material: ['Nylon'] },
  },
  {
    folder: '03-desert-camo-shorts',
    sku: 'desert-camo-cargo-shorts-m',
    title: 'Desert Camo Cargo Shorts Mens M Ripstop Tri-Color Military Camouflage Tan Brown',
    description: `<h2>Desert Camo Cargo Shorts</h2>
<p><strong>Size:</strong> Men's Medium</p>
<p><strong>Color:</strong> Desert Tri-Color Camo (Tan/Brown/Khaki)</p>
<p><strong>Condition:</strong> Pre-owned, excellent</p>
<h3>Details</h3>
<p>Military-style desert tri-color camouflage cargo shorts in ripstop fabric. Features cargo pockets and relaxed fit. Classic desert camo pattern in tan, brown, and khaki tones.</p>
<h3>Condition Notes</h3>
<ul><li>Excellent pre-owned condition</li><li>No stains, holes, or damage</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_EXCELLENT',
    conditionDescription: 'Pre-owned in excellent condition. No stains, holes, or damage.',
    categoryId: '15689',
    searchQuery: 'desert camo cargo shorts mens M ripstop',
    aspects: { Size: ['M'], Department: ['Men'], Type: ['Cargo Shorts'], Color: ['Brown', 'Tan'], Pattern: ['Camouflage'] },
  },
  {
    folder: '04-assc-reversible-shorts',
    sku: 'assc-reversible-mesh-shorts-l',
    title: 'Anti Social Social Club Reversible Mesh Shorts L Black Tie Dye Rose Floral ASSC',
    description: `<h2>Anti Social Social Club Reversible Mesh Shorts</h2>
<p><strong>Size:</strong> Large</p>
<p><strong>Color:</strong> Black / Multicolor Tie-Dye Rose Floral (Reversible)</p>
<p><strong>Condition:</strong> Pre-owned, good</p>
<h3>Details</h3>
<p>Anti Social Social Club reversible mesh basketball shorts. One side features black mesh with ASSC logo print and multicolor tie-dye trim. Reverse side is a bold multicolor tie-dye rose/floral pattern. Elastic waistband. Two looks in one pair.</p>
<h3>Condition Notes</h3>
<ul><li>Good pre-owned condition</li><li>Normal wash wear</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_GOOD',
    conditionDescription: 'Pre-owned in good condition. Normal wash wear. No holes or major flaws.',
    categoryId: '15689',
    searchQuery: 'Anti Social Social Club reversible mesh shorts ASSC',
    aspects: { Brand: ['Anti Social Social Club'], Size: ['L'], Department: ['Men'], Type: ['Athletic Shorts'], Color: ['Black', 'Multicolor'], Pattern: ['Floral'], Material: ['Polyester'] },
  },
  {
    folder: '05-carhartt-newel-pant',
    sku: 'carhartt-newel-pant-32',
    title: 'Carhartt WIP Newel Pant Relaxed Taper Mens 32 Light Wash Denim Button Fly Jeans',
    description: `<h2>Carhartt WIP Newel Pant</h2>
<p><strong>Size:</strong> 32</p>
<p><strong>Color:</strong> Light Wash / Stone Wash</p>
<p><strong>Condition:</strong> Pre-owned, good</p>
<h3>Details</h3>
<p>Carhartt WIP Newel Pant in a relaxed taper fit. Light stone wash denim with button fly closure. Classic Carhartt WIP quality construction.</p>
<h3>Condition Notes</h3>
<ul><li>Good pre-owned condition</li><li>Normal denim wear/fading</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_GOOD',
    conditionDescription: 'Pre-owned in good condition. Normal denim wear and fading consistent with use.',
    categoryId: '11483',
    searchQuery: 'Carhartt WIP Newel Pant relaxed taper 32 light wash',
    aspects: { Brand: ['Carhartt WIP'], 'Waist Size': ['32'], Department: ['Men'], Type: ['Jeans'], Color: ['Blue'], Style: ['Relaxed Taper'], 'Closure Type': ['Button Fly'], Material: ['Denim'] },
  },
  {
    folder: '06-blueair-filter',
    sku: 'blueair-311-auto-filter-new-2',
    title: 'Blueair Blue Pure 311 Auto Genuine Replacement Filter Particle Carbon New Sealed',
    description: `<h2>Blueair Blue Pure 311 Auto Replacement Filter</h2>
<p><strong>Compatibility:</strong> Blue Pure 311 Auto</p>
<p><strong>Type:</strong> Particle + Carbon Combination Filter</p>
<p><strong>Condition:</strong> Brand New, Factory Sealed</p>
<h3>Details</h3>
<p>Genuine Blueair replacement filter for the Blue Pure 311 Auto air purifier. Combination Particle + Carbon filter featuring HEPASilent technology. Removes airborne particles like pollen, dust, and more, plus activated coconut carbon to remove household odors. Factory sealed with holographic authenticity sticker.</p>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'NEW',
    conditionDescription: 'Brand new, factory sealed in original packaging.',
    categoryId: '43585',
    searchQuery: 'Blueair Blue Pure 311 Auto replacement filter particle carbon',
    aspects: { Brand: ['Blueair'], Type: ['Air Purifier Filter'], 'Compatible Brand': ['Blueair'], 'Compatible Model': ['Blue Pure 311 Auto'] },
  },
  {
    folder: '07-nike-killshot-og-sp',
    sku: 'nike-killshot-og-sp-11',
    title: 'Nike Killshot OG SP Sail Gorge Green CU9180-100 Mens Size 11 Retro Tennis Shoe',
    description: `<h2>Nike Killshot OG SP</h2>
<p><strong>Size:</strong> Men's 11</p>
<p><strong>Color:</strong> Sail/Gorge Green</p>
<p><strong>Style:</strong> CU9180-100</p>
<p><strong>Condition:</strong> Pre-owned, good</p>
<h3>Details</h3>
<p>Nike Killshot OG SP in the Sail/Gorge Green colorway. Classic retro tennis silhouette with suede and mesh upper, green leather Swoosh, and gum outsole. Comes with original Nike box.</p>
<h3>Condition Notes</h3>
<ul><li>Good pre-owned condition</li><li>Normal wear on outsole</li><li>Includes original box</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_GOOD',
    conditionDescription: 'Pre-owned in good condition. Normal wear. Includes original Nike box.',
    categoryId: '15709',
    searchQuery: 'Nike Killshot OG SP CU9180-100 size 11',
    aspects: { Brand: ['Nike'], 'US Shoe Size': ['11'], Department: ['Men'], Model: ['Killshot OG SP'], Color: ['White', 'Green'], Style: ['CU9180-100'], Type: ['Athletic Shoes'] },
  },
  {
    folder: '08-keen-newport-sandals',
    sku: 'keen-newport-kids-3-nwob',
    title: 'KEEN Newport H2 Kids Water Sandals Size 3 Youth Blue Black Waterproof Hiking New',
    description: `<h2>KEEN Newport H2 Kids Water Sandals</h2>
<p><strong>Size:</strong> Youth 3 US</p>
<p><strong>Color:</strong> Blue/Black</p>
<p><strong>Condition:</strong> New Without Original Box</p>
<h3>Details</h3>
<p>KEEN Newport H2 kids water sandals. Closed-toe design with bungee cord lacing system for easy on/off. Waterproof, washable upper. Non-marking rubber outsole. Perfect for water activities, hiking, and everyday wear. Made in Cambodia.</p>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'NEW_OTHER',
    conditionDescription: 'New without original box. Never worn.',
    categoryId: '57974',
    searchQuery: 'KEEN Newport H2 kids youth size 3 water sandals',
    aspects: { Brand: ['KEEN'], 'US Shoe Size': ['3'], Department: ['Kids'], Model: ['Newport H2'], Color: ['Blue', 'Black'], Type: ['Sandals'] },
  },
  {
    folder: '09-nike-air-flight-89',
    sku: 'nike-air-flight-89-11',
    title: 'Nike Air Flight 89 White Dark Royal Blue CN5668-101 Mens Size 11 Basketball OG',
    description: `<h2>Nike Air Flight 89</h2>
<p><strong>Size:</strong> Men's 11</p>
<p><strong>Color:</strong> White/Dark Royal Blue</p>
<p><strong>Style:</strong> CN5668-101</p>
<p><strong>Condition:</strong> Pre-owned, fair</p>
<h3>Details</h3>
<p>Nike Air Flight 89 in the classic White/Dark Royal Blue colorway. Retro basketball shoe featuring leather upper, Air cushioning, and iconic "NIKE AIR" embroidered heel branding. Comes with original Nike box.</p>
<h3>Condition Notes</h3>
<ul><li>Fair pre-owned condition</li><li>Visible wear on upper and sole</li><li>Includes original box</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_ACCEPTABLE',
    conditionDescription: 'Pre-owned in fair condition. Visible wear on upper and outsole. Includes original Nike box.',
    categoryId: '15709',
    searchQuery: 'Nike Air Flight 89 CN5668-101 white blue size 11',
    aspects: { Brand: ['Nike'], 'US Shoe Size': ['11'], Department: ['Men'], Model: ['Air Flight 89'], Color: ['White', 'Blue'], Style: ['CN5668-101'], Type: ['Athletic Shoes'] },
  },
  {
    folder: '10-adidas-stan-smith',
    sku: 'adidas-stan-smith-green-11',
    title: 'Adidas Stan Smith White Green Classic Mens Size 11 Leather Tennis Shoe With Box',
    description: `<h2>Adidas Stan Smith</h2>
<p><strong>Size:</strong> Men's 11 US</p>
<p><strong>Color:</strong> White/Green</p>
<p><strong>Condition:</strong> Pre-owned</p>
<h3>Details</h3>
<p>Classic Adidas Stan Smith in the iconic White/Green colorway. Smooth leather upper with perforated 3-Stripes, green heel tab with gold Stan Smith branding, and rubber cupsole. Comes with original blue Adidas box.</p>
<h3>Condition Notes</h3>
<ul><li>Pre-owned with wear</li><li>Some scuffing and yellowing on sole</li><li>Includes original box</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_GOOD',
    conditionDescription: 'Pre-owned with normal wear. Some scuffing and sole yellowing. Includes original Adidas box.',
    categoryId: '15709',
    searchQuery: 'Adidas Stan Smith white green mens size 11',
    aspects: { Brand: ['adidas'], 'US Shoe Size': ['11'], Department: ['Men'], Model: ['Stan Smith'], Color: ['White', 'Green'], Type: ['Athletic Shoes'], Material: ['Leather'] },
  },
  {
    folder: '11-fly-london-chelsea',
    sku: 'fly-london-shod-chelsea-eu44',
    title: 'Fly London SHOD Chelsea Boot Chocolate Brown Goat Suede Mens EU 44 US 11 w/ Box',
    description: `<h2>Fly London SHOD Chelsea Boot</h2>
<p><strong>Size:</strong> EU 44 (US 11)</p>
<p><strong>Color:</strong> Chocolate Brown</p>
<p><strong>Material:</strong> Goat Suede</p>
<p><strong>Condition:</strong> Pre-owned, excellent (worn 1-2 times)</p>
<h3>Details</h3>
<p>Fly London SHOD107FLY Chelsea boot in chocolate brown goat suede. Elastic side panels, pull tab, leather sole. Made in Portugal. Minimal wear — worn only once or twice. Comes with original Fly London box.</p>
<h3>Condition Notes</h3>
<ul><li>Excellent condition — worn 1-2 times</li><li>Minimal sole wear</li><li>Includes original box</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_EXCELLENT',
    conditionDescription: 'Pre-owned in excellent condition. Worn only 1-2 times. Minimal wear. Includes original Fly London box.',
    categoryId: '11498',
    searchQuery: 'Fly London SHOD Chelsea boot suede brown EU 44',
    aspects: { Brand: ['Fly London'], 'US Shoe Size': ['11'], 'EU Shoe Size': ['44'], Department: ['Men'], Model: ['SHOD107FLY'], Color: ['Brown'], Type: ['Chelsea Boots'], Material: ['Suede'] },
  },
  {
    folder: '12-nb-550-white',
    sku: 'nb-550-bb550pb1-white-11',
    title: 'New Balance 550 BB550PB1 All White Leather Mens Size 11 Basketball Retro w/ Box',
    description: `<h2>New Balance 550 (BB550PB1)</h2>
<p><strong>Size:</strong> Men's 11</p>
<p><strong>Color:</strong> White/White</p>
<p><strong>Style:</strong> BB550PB1</p>
<p><strong>Condition:</strong> Pre-owned, good</p>
<h3>Details</h3>
<p>New Balance 550 in the all-white BB550PB1 colorway. Full leather upper with perforated details, retro basketball silhouette, and "550" branding on the heel. Comes with original New Balance box.</p>
<h3>Condition Notes</h3>
<ul><li>Good pre-owned condition</li><li>Some outsole wear and minor scuffing</li><li>Includes original box</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_GOOD',
    conditionDescription: 'Pre-owned in good condition. Some outsole wear and minor scuffing. Includes original box.',
    categoryId: '15709',
    searchQuery: 'New Balance 550 BB550PB1 white size 11',
    aspects: { Brand: ['New Balance'], 'US Shoe Size': ['11'], Department: ['Men'], Model: ['550'], Color: ['White'], Style: ['BB550PB1'], Type: ['Athletic Shoes'] },
  },
  {
    folder: '13-see-kai-run-atlas',
    sku: 'see-kai-run-atlas-ii-wp-13k',
    title: 'See Kai Run Atlas II WP Waterproof Boots Kids Size 13 Navy Gradient Insulated',
    description: `<h2>See Kai Run Atlas II WP/IN</h2>
<p><strong>Size:</strong> Kids 13</p>
<p><strong>Color:</strong> Navy/Gradient</p>
<p><strong>Style:</strong> WPS103U235</p>
<p><strong>Condition:</strong> Pre-owned, good</p>
<h3>Details</h3>
<p>See Kai Run Atlas II waterproof insulated winter boots for kids. Features velcro straps for easy on/off, fleece lining for warmth, and waterproof construction. Navy blue with gradient accents. Great for cold weather and snow.</p>
<h3>Condition Notes</h3>
<ul><li>Good pre-owned condition</li><li>Normal wear on outsole</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_GOOD',
    conditionDescription: 'Pre-owned in good condition. Normal wear on outsole. Waterproof and insulated, still fully functional.',
    categoryId: '57974',
    searchQuery: 'See Kai Run Atlas II WP waterproof boots kids size 13',
    aspects: { Brand: ['See Kai Run'], 'US Shoe Size': ['13'], Department: ['Kids'], Model: ['Atlas II WP'], Color: ['Blue'], Type: ['Winter Boots'] },
  },
  {
    folder: '14-plae-ty-raven-camo',
    sku: 'plae-ty-raven-camo-8y',
    title: 'PLAE Ty Raven Camo Youth Size 8 Kids Sneakers Hook Loop Strap Shoes With Box',
    description: `<h2>PLAE Ty Youth Sneakers — Raven/Camo</h2>
<p><strong>Size:</strong> Youth 8 US</p>
<p><strong>Color:</strong> Raven/Camo</p>
<p><strong>Style:</strong> 102021-063</p>
<p><strong>Condition:</strong> Pre-owned, good</p>
<h3>Details</h3>
<p>PLAE Ty kids sneakers in Raven/Camo colorway. Features hook-and-loop strap closure, mesh and suede upper, and PLAE's signature customizable toe cap. Made in Vietnam. Includes original PLAE box.</p>
<h3>Condition Notes</h3>
<ul><li>Good pre-owned condition</li><li>Normal wear</li><li>Includes original box</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_GOOD',
    conditionDescription: 'Pre-owned in good condition. Normal wear. Includes original PLAE box.',
    categoryId: '57974',
    searchQuery: 'PLAE Ty Raven Camo youth size 8 kids shoes',
    aspects: { Brand: ['PLAE'], 'US Shoe Size': ['8'], Department: ['Kids'], Model: ['Ty'], Color: ['Gray', 'Green'], Type: ['Sneakers'], 'Closure Type': ['Hook & Loop'] },
  },
  {
    folder: '15-plae-ty-navy-steel',
    sku: 'plae-ty-navy-steel-5-5y',
    title: 'PLAE Ty Navy Steel Toddler Size 5.5 Kids Sneakers Hook Loop Strap Shoes With Box',
    description: `<h2>PLAE Ty Toddler Sneakers — Navy/Steel</h2>
<p><strong>Size:</strong> Youth 5.5 US</p>
<p><strong>Color:</strong> Navy/Steel</p>
<p><strong>Style:</strong> 102021-404</p>
<p><strong>Condition:</strong> Pre-owned, good</p>
<h3>Details</h3>
<p>PLAE Ty toddler sneakers in Navy/Steel colorway. Features hook-and-loop strap closure, mesh and suede upper with yellow accent stripe, green pull tab, and PLAE's signature customizable toe cap. Made in Vietnam. Includes original PLAE box.</p>
<h3>Condition Notes</h3>
<ul><li>Good pre-owned condition</li><li>Normal toddler wear</li><li>Includes original box</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_GOOD',
    conditionDescription: 'Pre-owned in good condition. Normal toddler wear. Includes original PLAE box.',
    categoryId: '57974',
    searchQuery: 'PLAE Ty Navy Steel toddler size 5.5 kids shoes',
    aspects: { Brand: ['PLAE'], 'US Shoe Size': ['5.5'], Department: ['Kids'], Model: ['Ty'], Color: ['Blue', 'Gray'], Type: ['Sneakers'], 'Closure Type': ['Hook & Loop'] },
  },
  {
    folder: '16-kamik-sierra-n',
    sku: 'kamik-sierra-n-navy-2k',
    title: 'Kamik Sierra N Kids Snow Boots Size 2 Navy Waterproof Winter Insulated With Box',
    description: `<h2>Kamik Sierra N Kids Snow Boots</h2>
<p><strong>Size:</strong> Children's 2</p>
<p><strong>Color:</strong> Navy</p>
<p><strong>Model:</strong> NF4324 NAV</p>
<p><strong>Condition:</strong> Pre-owned, fair</p>
<h3>Details</h3>
<p>Kamik Sierra N winter snow boots for kids. Waterproof bottom construction with quilted nylon upper, zip side entry, and lace-up front. Insulated for cold weather. Navy blue. Comes with original Kamik box.</p>
<h3>Condition Notes</h3>
<ul><li>Fair pre-owned condition</li><li>Signs of regular use</li><li>Waterproof bottom still intact</li><li>Includes original box</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_ACCEPTABLE',
    conditionDescription: 'Pre-owned in fair condition. Signs of regular use but still functional. Waterproof bottom intact. Includes box.',
    categoryId: '57974',
    searchQuery: 'Kamik Sierra N kids snow boots size 2 navy waterproof',
    aspects: { Brand: ['Kamik'], 'US Shoe Size': ['2'], Department: ['Kids'], Model: ['Sierra N'], Color: ['Blue'], Type: ['Snow Boots'], Features: ['Waterproof'] },
  },
  {
    folder: '17-nike-kd-tiger-toddler',
    sku: 'nike-kd-tiger-toddler-6c',
    title: 'Nike KD Kevin Durant Toddler Shoes Size 6C Orange Tiger Tongue Patch Basketball',
    description: `<h2>Nike KD Toddler Basketball Shoes — Tiger Edition</h2>
<p><strong>Size:</strong> Toddler 6C</p>
<p><strong>Color:</strong> Orange/Black</p>
<p><strong>Condition:</strong> Pre-owned, fair</p>
<h3>Details</h3>
<p>Nike KD (Kevin Durant) toddler basketball shoes in orange/black colorway with adorable embroidered tiger face tongue patches. Mesh upper with synthetic overlays. Fun animal-themed design perfect for little ones.</p>
<h3>Condition Notes</h3>
<ul><li>Fair pre-owned condition</li><li>Visible wear consistent with toddler use</li><li>Tiger tongue patches intact</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_ACCEPTABLE',
    conditionDescription: 'Pre-owned in fair condition. Visible wear from toddler use. Tiger patches intact.',
    categoryId: '57974',
    searchQuery: 'Nike KD Kevin Durant toddler shoes tiger 6C orange',
    aspects: { Brand: ['Nike'], 'US Shoe Size': ['6C'], Department: ['Kids'], Color: ['Orange', 'Black'], Type: ['Athletic Shoes'] },
  },
  {
    folder: '18-nb-498-navy',
    sku: 'nb-498-ml498nvy-navy-11',
    title: 'New Balance 498 ML498NVY Mens Size 11 Navy Blue Gray White Running ABZORB Shoes',
    description: `<h2>New Balance 498 (ML498NVY)</h2>
<p><strong>Size:</strong> Men's 11</p>
<p><strong>Color:</strong> Navy/Gray/White</p>
<p><strong>Style:</strong> ML498NVY</p>
<p><strong>Condition:</strong> Pre-owned, fair</p>
<h3>Details</h3>
<p>New Balance 498 in the Navy colorway (ML498NVY). Features leather and mesh upper, ABZORB cushioning, and classic NB running silhouette. Manufactured 11/2019. No original box.</p>
<h3>Condition Notes</h3>
<ul><li>Fair pre-owned condition</li><li>Visible wear on upper and outsole</li><li>No original box</li></ul>
<h3>Shipping</h3>
<ul><li>FREE USPS Ground Advantage shipping</li><li>Ships within 1 business day</li></ul>
<p>From a smoke-free, pet-free home.</p>`,
    condition: 'USED_ACCEPTABLE',
    conditionDescription: 'Pre-owned in fair condition. Visible wear. No original box included.',
    categoryId: '15709',
    searchQuery: 'New Balance 498 ML498NVY navy size 11',
    aspects: { Brand: ['New Balance'], 'US Shoe Size': ['11'], Department: ['Men'], Model: ['498'], Color: ['Blue', 'Gray', 'White'], Style: ['ML498NVY'], Type: ['Athletic Shoes'] },
  },
];

// --- Helpers ---
function log(msg: string) { console.error(msg); }

function generateSku(base: string): string {
  const ts = Date.now().toString(36).slice(-4);
  return `${base}-${ts}`;
}

// --- R2 Upload ---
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
  }
  return urls;
}

// --- Pricing Research ---
async function researchPricing(client: EbayClient, searchQuery: string): Promise<number> {
  try {
    const res = await client.searchByKeyword(searchQuery, undefined, undefined, 20);
    const items = res?.itemSummaries || [];
    if (items.length === 0) return 0;

    const prices = items
      .map((c: ItemSummary) => parseFloat(c.price?.value || '0'))
      .filter((p: number) => p > 0)
      .sort((a: number, b: number) => a - b);

    if (prices.length === 0) return 0;

    // Trim outliers (20th-80th percentile) and take 90% of average
    const lo = Math.floor(prices.length * 0.2);
    const hi = Math.ceil(prices.length * 0.8);
    const trimmed = prices.slice(lo, hi);
    const pool = trimmed.length > 0 ? trimmed : prices;
    const avg = pool.reduce((a: number, b: number) => a + b, 0) / pool.length;
    return Math.round(avg * 0.9 * 100) / 100;
  } catch (e: any) {
    log(`    Pricing research failed: ${e.message}`);
    return 0;
  }
}

// --- Main ---
async function main() {
  const { values } = parseArgs({
    options: {
      'dry-run': { type: 'boolean', default: false },
      item: { type: 'string' },
    },
  });

  const dryRun = values['dry-run'] ?? false;
  const itemFilter = values.item ? parseInt(values.item) : undefined;

  const ebayConfig: EbayConfig = {
    clientId: process.env.EBAY_API_CLIENT!,
    clientSecret: process.env.EBAY_API_SECRET!,
    refreshToken: process.env.EBAY_REFRESH_TOKEN!,
    environment: (process.env.EBAY_ENV as 'production' | 'sandbox') || 'production',
  };
  const client = new EbayClient(ebayConfig);

  const results: any[] = [];
  const errors: any[] = [];

  const itemsToProcess = itemFilter !== undefined
    ? [ITEMS[itemFilter - 1]].filter(Boolean)
    : ITEMS;

  log(`\n=== Batch eBay Listing Pipeline ===`);
  log(`Processing ${itemsToProcess.length} items${dryRun ? ' [DRY RUN]' : ''}\n`);

  for (let i = 0; i < itemsToProcess.length; i++) {
    const item = itemsToProcess[i];
    const idx = ITEMS.indexOf(item) + 1;
    const dir = join(ITEMS_DIR, item.folder);

    log(`--- [${i + 1}/${itemsToProcess.length}] ${item.title.slice(0, 60)}... ---`);

    if (!existsSync(dir)) {
      log(`  SKIP: folder not found: ${dir}`);
      errors.push({ sku: item.sku, error: 'Folder not found' });
      continue;
    }

    const jpgs = readdirSync(dir).filter(f => /\.(jpg|jpeg|png)$/i.test(f)).sort();
    if (jpgs.length === 0) {
      log(`  SKIP: no photos found`);
      errors.push({ sku: item.sku, error: 'No photos' });
      continue;
    }
    log(`  Photos: ${jpgs.length}`);

    // Upload to R2
    log(`  Uploading to R2...`);
    let imageUrls: string[];
    try {
      imageUrls = await uploadToR2(dir, item.sku);
      log(`  Uploaded ${imageUrls.length} photos`);
    } catch (e: any) {
      log(`  UPLOAD FAILED: ${e.message}`);
      errors.push({ sku: item.sku, error: `Upload failed: ${e.message}` });
      continue;
    }

    // Research pricing
    log(`  Researching price: "${item.searchQuery}"`);
    const autoPrice = await researchPricing(client, item.searchQuery);
    const price = item.priceOverride || (autoPrice > 0 ? autoPrice : 24.99);
    log(`  Price: $${price.toFixed(2)}${autoPrice > 0 ? ` (from comps)` : ' (default)'}`);

    if (dryRun) {
      log(`  [DRY RUN] Would create listing\n`);
      results.push({ sku: item.sku, title: item.title, price: price.toFixed(2), photos: imageUrls.length, dryRun: true });
      continue;
    }

    // Create inventory item
    const sku = generateSku(item.sku);
    log(`  Creating inventory: ${sku}`);
    try {
      await client.createInventoryItem(sku, {
        availability: { shipToLocationAvailability: { quantity: 1 } },
        condition: item.condition,
        conditionDescription: item.conditionDescription,
        product: {
          title: item.title,
          description: item.description,
          aspects: item.aspects,
          imageUrls,
        },
      } as any);
    } catch (e: any) {
      log(`  INVENTORY FAILED: ${e.message}`);
      errors.push({ sku, error: `Inventory: ${e.message}` });
      continue;
    }

    // Create offer
    log(`  Creating offer...`);
    let offerId: string;
    try {
      const offerRes = await client.createOffer({
        sku,
        marketplaceId: 'EBAY_US',
        format: 'FIXED_PRICE',
        availableQuantity: 1,
        categoryId: item.categoryId,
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
      offerId = offerRes.offerId;
      log(`  Offer: ${offerId}`);
    } catch (e: any) {
      log(`  OFFER FAILED: ${e.message}`);
      errors.push({ sku, error: `Offer: ${e.message}` });
      continue;
    }

    // Publish
    log(`  Publishing...`);
    try {
      const pubRes = await client.publishOffer(offerId);
      const listingUrl = `https://www.ebay.com/itm/${pubRes.listingId}`;
      log(`  LIVE: ${listingUrl}\n`);
      results.push({ sku, title: item.title, price: price.toFixed(2), listingId: pubRes.listingId, listingUrl, photos: imageUrls.length });
    } catch (e: any) {
      log(`  PUBLISH FAILED: ${e.message}`);
      errors.push({ sku, offerId, error: `Publish: ${e.message}` });
    }
  }

  // Summary
  log(`\n=== RESULTS ===`);
  log(`Successful: ${results.filter(r => !r.dryRun).length}`);
  log(`Errors: ${errors.length}`);

  console.log(JSON.stringify({ results, errors }, null, 2));
}

main().catch((err) => {
  console.error(`\nFatal error: ${err.message}`);
  process.exit(1);
});
