const data = JSON.parse(process.argv[2] ?? '{}');
const url = data.url || (Array.isArray(data.alias) ? data.alias[0] : '');

if (!url) {
  process.exit(1);
}

console.log(url);
