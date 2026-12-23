import { ImageResponse } from '@vercel/og';
import fs from 'node:fs';
import path from 'node:path';

const paper = '#fffdf7';
const cream = '#f6efe1';
const ink = '#1b2a3d';
const inkMuted = '#52616f';
const goldDeep = '#92400e';
const skyDeep = '#0369a1';

const element = {
  type: 'div',
  props: {
    style: {
      width: '1200px',
      height: '630px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      background: `radial-gradient(circle at 50% 0%, ${cream} 0%, ${paper} 60%)`,
      fontFamily: 'Inter, sans-serif',
    },
    children: [
      // Ambient gold glow
      {
        type: 'div',
        props: {
          style: {
            position: 'absolute', bottom: '-120px', left: '-120px',
            width: '480px', height: '480px', borderRadius: '9999px',
            background: 'rgba(212, 168, 67, 0.18)', filter: 'blur(80px)',
          },
        },
      },
      // Ambient sky glow
      {
        type: 'div',
        props: {
          style: {
            position: 'absolute', top: '-100px', right: '-100px',
            width: '440px', height: '440px', borderRadius: '9999px',
            background: 'rgba(14, 165, 233, 0.16)', filter: 'blur(80px)',
          },
        },
      },
      { type: 'img', props: { src: 'data:image/png;base64,' + fs.readFileSync('public/logo-light.png').toString('base64'), width: 800, height: 250 } },
      {
        type: 'div',
        props: {
          style: { fontSize: '28px', fontWeight: 500, color: inkMuted, marginTop: '34px' },
          children: 'Error fares & point deals from 19 Texas airports',
        },
      },
    ],
  },
};

const png = new ImageResponse(element, { width: 1200, height: 630 });
const buf = Buffer.from(await png.arrayBuffer());
const outPath = path.resolve('./public/og-image.png');
fs.writeFileSync(outPath, buf);
console.log('Wrote', outPath, buf.length, 'bytes');
