import fs from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const storePath = path.join(scriptDirectory, '..', 'server', 'data', 'store.json');
const siteOrigin = 'https://vibecinemas-git.pages.dev';

function ask(prompt) {
  const readline = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => readline.question(prompt, (answer) => {
    readline.close();
    resolve(answer.trim());
  }));
}

function askSecret(prompt) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
    throw new Error('Chạy lệnh này trong terminal tương tác của VS Code để nhập mật khẩu an toàn.');
  }

  return new Promise((resolve, reject) => {
    let value = '';
    process.stdout.write(prompt);
    const cleanup = () => {
      process.stdin.removeListener('data', onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write('\n');
    };
    const onData = (chunk) => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003') {
          cleanup();
          reject(new Error('Đã hủy nhập mật khẩu.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          cleanup();
          resolve(value);
          return;
        }
        if (character === '\u007f' || character === '\b') {
          if (value.length) {
            value = value.slice(0, -1);
            process.stdout.write('\b \b');
          }
          continue;
        }
        if (character >= ' ') {
          value += character;
          process.stdout.write('*');
        }
      }
    };
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on('data', onData);
  });
}

async function postJson(url, payload, cookie) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || `Yêu cầu thất bại (${response.status}).`);
  return { result, response };
}

const localStore = JSON.parse(await fs.readFile(storePath, 'utf8'));
const localEmail = (await ask('Email tài khoản local cần chuyển lịch sử: ')).toLowerCase();
const localUser = localStore.users?.find((user) => user.email?.toLowerCase() === localEmail);
if (!localUser) throw new Error('Không tìm thấy tài khoản đó trong dữ liệu local.');

const bookings = (localStore.bookings ?? []).filter((booking) => booking.userId === localUser.id);
if (!bookings.length) throw new Error('Tài khoản local này không có đơn đặt vé để chuyển.');

console.info(`Sẽ nhập ${bookings.length} đơn cho tài khoản cùng email trên website.`);
console.info('Thông tin đơn (có thể gồm tên, liên hệ, ghế và mã vé) sẽ được gửi qua HTTPS đến website.');
console.info('Mật khẩu tài khoản local không được chuyển. Vé QR hợp lệ được giữ; các đơn đang hoạt động sẽ tiếp tục giữ ghế.');
const confirmation = await ask(`Để tiếp tục, nhập NHAP ${bookings.length}: `);
if (confirmation !== `NHAP ${bookings.length}`) throw new Error('Đã hủy. Không có dữ liệu nào được gửi.');

const adminEmail = await ask('Email tài khoản Admin trên website: ');
const adminPassword = await askSecret('Mật khẩu Admin (không hiển thị): ');
const { response: loginResponse } = await postJson(`${siteOrigin}/api/auth/login`, {
  email: adminEmail,
  password: adminPassword,
});
const cookie = loginResponse.headers.get('set-cookie')?.split(';', 1)[0];
if (!cookie) throw new Error('Đăng nhập thành công nhưng không nhận được session cookie.');

let imported = 0;
let alreadyPresent = 0;
for (const booking of bookings) {
  const copy = { ...booking };
  if (copy.ticket) {
    copy.ticket = { ...copy.ticket };
    delete copy.ticket.qrDataUrl;
  }
  const { result } = await postJson(`${siteOrigin}/api/admin/migrate-local-booking`, {
    targetEmail: localUser.email,
    booking: copy,
  }, cookie);
  if (result.imported) imported += 1;
  else alreadyPresent += 1;
}

console.info(`Hoàn tất: ${imported} đơn mới được nhập; ${alreadyPresent} đơn đã có sẵn.`);
