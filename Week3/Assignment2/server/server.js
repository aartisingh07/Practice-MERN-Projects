import 'dotenv/config';
import { createApp } from './src/app.js';

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

app.listen(PORT, () => {
  console.log(`Image Upload API listening on http://localhost:${PORT}`);
});
