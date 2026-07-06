import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);
const STORAGE_PATH = process.env.STORAGE_PATH || path.join(process.cwd(), 'data');

app.use(cors());
app.use(morgan('combined'));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/updates/latest', (_req, res) => {
  const manifestPath = path.join(STORAGE_PATH, 'latest.json');

  if (!fs.existsSync(manifestPath)) {
    return res.status(404).json({ error: 'No update manifest found' });
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  res.json(manifest);
});

app.get('/api/updates/:channel/latest', (req, res) => {
  const { channel } = req.params;
  const manifestPath = path.join(STORAGE_PATH, `${channel}.json`);

  if (!fs.existsSync(manifestPath)) {
    return res.status(404).json({ error: `No manifest for channel: ${channel}` });
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  res.json(manifest);
});

app.get('/api/download/:platform/:arch/:filename', (req, res) => {
  const { platform, arch, filename } = req.params;
  const filePath = path.join(STORAGE_PATH, platform, arch, filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found' });
  }

  res.download(filePath);
});

app.get('/api/manifest/:version', (req, res) => {
  const { version } = req.params;
  const manifestPath = path.join(STORAGE_PATH, 'manifests', `${version}.json`);

  if (!fs.existsSync(manifestPath)) {
    return res.status(404).json({ error: `Manifest for version ${version} not found` });
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  res.json(manifest);
});

app.listen(PORT, () => {
  console.log(`Update server listening on port ${PORT}`);
});
