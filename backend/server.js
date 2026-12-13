import { createApp } from './src/app.js';

const port = Number(process.env.PORT || 4000);
const app = createApp();

app.listen(port, () => {
  console.log(`Clinique Asma — API de rendez-vous sur http://localhost:${port}`);
  console.log(`Santé : http://localhost:${port}/api/health`);
});
