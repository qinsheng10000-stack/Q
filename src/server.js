import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  createAppointment,
  createMedicalRecord,
  createPet,
  createTransaction,
  generateScienceContent,
  getDashboard,
  listAppointments,
  listMedicalRecords,
  listPets,
  listScienceContents,
  listTransactions,
  updateAppointmentStatus
} from './database.js';

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.resolve('public');

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8'
};

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const body = Buffer.concat(chunks).toString('utf8');
  return body ? JSON.parse(body) : {};
}

async function handleApi(request, response, pathname) {
  try {
    if (request.method === 'GET' && pathname === '/api/dashboard') return sendJson(response, 200, await getDashboard());
    if (request.method === 'GET' && pathname === '/api/pets') return sendJson(response, 200, await listPets());
    if (request.method === 'POST' && pathname === '/api/pets') return sendJson(response, 201, await createPet(await readJson(request)));
    if (request.method === 'GET' && pathname === '/api/appointments') return sendJson(response, 200, await listAppointments());
    if (request.method === 'POST' && pathname === '/api/appointments') return sendJson(response, 201, await createAppointment(await readJson(request)));
    if (request.method === 'PATCH' && pathname.startsWith('/api/appointments/')) {
      const id = pathname.split('/').at(-1);
      const body = await readJson(request);
      return sendJson(response, 200, await updateAppointmentStatus(id, body.status));
    }
    if (request.method === 'GET' && pathname === '/api/transactions') return sendJson(response, 200, await listTransactions());
    if (request.method === 'POST' && pathname === '/api/transactions') return sendJson(response, 201, await createTransaction(await readJson(request)));
    if (request.method === 'GET' && pathname === '/api/medical-records') return sendJson(response, 200, await listMedicalRecords());
    if (request.method === 'POST' && pathname === '/api/medical-records') return sendJson(response, 201, await createMedicalRecord(await readJson(request)));
    if (request.method === 'GET' && pathname === '/api/science') return sendJson(response, 200, await listScienceContents());
    if (request.method === 'POST' && pathname === '/api/science/generate') return sendJson(response, 201, await generateScienceContent((await readJson(request)).topic));

    return sendJson(response, 404, { message: '没有找到接口' });
  } catch (error) {
    return sendJson(response, 400, { message: error.message || '请求处理失败' });
  }
}

async function serveStatic(response, pathname) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.normalize(path.join(PUBLIC_DIR, safePath));
  if (!filePath.startsWith(PUBLIC_DIR)) return sendJson(response, 403, { message: '禁止访问' });

  try {
    const file = await readFile(filePath);
    response.writeHead(200, { 'Content-Type': contentTypes[path.extname(filePath)] || 'application/octet-stream' });
    response.end(file);
  } catch {
    const index = await readFile(path.join(PUBLIC_DIR, 'index.html'));
    response.writeHead(200, { 'Content-Type': contentTypes['.html'] });
    response.end(index);
  }
}

export function createAppServer() {
  return createServer(async (request, response) => {
    const url = new URL(request.url, `http://${request.headers.host}`);
    if (url.pathname.startsWith('/api/')) return handleApi(request, response, url.pathname);
    return serveStatic(response, url.pathname);
  });
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  createAppServer().listen(PORT, () => {
    console.log(`宠屿时光门店管理系统已启动：http://localhost:${PORT}`);
  });
}
