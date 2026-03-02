#!/usr/bin/env bun
/**
 * Upload photos to Cloudflare R2
 */

import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { readFileSync } from 'fs';

// Read environment variables
const config = {
  accessKeyId: process.env.R2_ACCESS_KEY_ID!,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  endpoint: process.env.R2_ENDPOINT!,
  bucketName: process.env.R2_BUCKET_NAME!,
  publicUrl: process.env.R2_PUBLIC_URL!,
};

// Configure R2 client (S3-compatible)
const s3Client = new S3Client({
  region: 'auto',
  endpoint: config.endpoint,
  credentials: {
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
  },
});

async function uploadPhotos(photoDir: string, prefix: string = '') {
  // Get all JPG files from directory
  const fs = await import('fs');
  const path = await import('path');

  const allFiles = fs.readdirSync(photoDir);
  const photos = allFiles
    .filter(file => file.toLowerCase().endsWith('.jpg'))
    .sort();

  const uploadedUrls: string[] = [];

  console.log('📸 Uploading photos to Cloudflare R2...');
  console.log('Bucket:', config.bucketName);
  console.log('Endpoint:', config.endpoint);
  console.log('');

  for (const photo of photos) {
    const filePath = `${photoDir}/${photo}`;
    const fileContent = readFileSync(filePath);
    const key = prefix ? `${prefix}/${photo}` : photo;

    console.log(`Uploading ${photo}...`);

    try {
      const command = new PutObjectCommand({
        Bucket: config.bucketName,
        Key: key,
        Body: fileContent,
        ContentType: 'image/jpeg',
      });

      await s3Client.send(command);

      const publicUrl = `${config.publicUrl}/${key}`;
      uploadedUrls.push(publicUrl);
      console.log(`✅ Uploaded: ${publicUrl}`);
    } catch (error: any) {
      console.error(`❌ Error uploading ${photo}:`, error.message);
      console.error('Details:', error);
    }
  }

  console.log('');
  console.log(`✅ Successfully uploaded ${uploadedUrls.length}/${photos.length} photos!`);
  console.log('');

  return uploadedUrls;
}

// Get photo directory and prefix from command line or use default
const photoDir =
  process.argv[2] ||
  '/Users/jbwashington/Library/Mobile Documents/com~apple~CloudDocs/eBay/blueair-filter-411';
const prefix = process.argv[3] || 'blueair-filter';

uploadPhotos(photoDir, prefix)
  .then((urls) => {
    console.log('Photo URLs:');
    urls.forEach((url, i) => console.log(`  ${i + 1}. ${url}`));
    console.log('');
    console.log('JSON array:');
    console.log(JSON.stringify(urls, null, 2));
  })
  .catch((error) => {
    console.error('Failed to upload photos:', error);
    process.exit(1);
  });
