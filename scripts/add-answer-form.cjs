const fs = require('node:fs');
const zlib = require('node:zlib');
const files = [1, 2, 3, 4].map(n => `v5-parts/part-0${n}.txt`);
let page = zlib.gunzipSync(Buffer.from(files.map(file => fs.readFileSync(file, 'utf8').trim()).join(''), 'base64')).toString();
const oldText = "<p>'+htmlText(task.text)+'</p><p><a href=";
const newText = "<p>'+htmlText(task.text)+'</p>'+window.BarskovAnswerCheck.renderForm(task)+'<p><a href=";
if (!page.includes(newText)) {
  if (!page.includes(oldText)) throw new Error('Не найдена карточка задачи в упакованной странице');
  page = page.replace(oldText, newText);
}
const data = zlib.gzipSync(Buffer.from(page)).toString('base64');
const chunk = Math.ceil(data.length / files.length);
files.forEach((file, index) => fs.writeFileSync(file, data.slice(index * chunk, (index + 1) * chunk)));
console.log('Блок проверки добавлен в уроки и старый поиск');
