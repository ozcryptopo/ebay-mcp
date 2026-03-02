#!/usr/bin/env bun
/**
 * Upload MR530 photos to Cloudflare R2
 */

import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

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

async function uploadPhotos() {
  const photoDir = '/Users/jbwashington/Library/Mobile Documents/com~apple~CloudDocs/eBay';

  // Find the MR530 directory
  const allDirs = readdirSync(photoDir);
  const mr530Dir = allDirs.find(dir => {
    const fullPath = join(photoDir, dir);
    try {
      return statSync(fullPath).isDirectory() && dir.toLowerCase().includes('mr530');
    } catch {
      return false;
    }
  });

  if (!mr530Dir) {
    throw new Error('MR530 directory not found');
  }

  const fullPath = join(photoDir, mr530Dir);
  const prefix = 'nb-mr530ewb';

  console.log('Found directory:', fullPath);

  const allFiles = readdirSync(fullPath);
  const photos = allFiles
    .filter(file => file.toLowerCase().endsWith('.jpg'))
    .sort();

  const uploadedUrls: string[] = [];

  console.log('📸 Uploading MR530 photos to Cloudflare R2...');
  console.log('Bucket:', config.bucketName);
  console.log('');

  for (const photo of photos) {
    const filePath = `${fullPath}/${photo}`;
    const fileContent = readFileSync(filePath);
    const key = `${prefix}/${photo}`;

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
    }
  }

  console.log('');
  console.log(`✅ Successfully uploaded ${uploadedUrls.length}/${photos.length} photos!`);
  console.log('');

  return uploadedUrls;
}

uploadPhotos()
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
