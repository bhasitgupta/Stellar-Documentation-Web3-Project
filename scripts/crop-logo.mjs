import sharp from 'sharp';
import path from 'path';

async function cropLogo() {
  const input = path.resolve('public/verimind-logo.png');
  
  // 1. Main gold seal + VeriMind banner below it (perfect tight box)
  await sharp(input)
    .extract({ left: 240, top: 30, width: 544, height: 460 })
    .toFile(path.resolve('public/logo.png.tmp'));
  
  // Replace file
  const fs = await import('fs');
  fs.renameSync(path.resolve('public/logo.png.tmp'), path.resolve('public/logo.png'));
  console.log('✅ Generated clean tight public/logo.png');

  // 2. Standalone circular gold seal emblem (icon only)
  await sharp(input)
    .extract({ left: 270, top: 30, width: 484, height: 360 })
    .toFile(path.resolve('public/logo-icon.png.tmp'));

  fs.renameSync(path.resolve('public/logo-icon.png.tmp'), path.resolve('public/logo-icon.png'));
  console.log('✅ Generated clean tight public/logo-icon.png');
}

cropLogo().catch(console.error);
