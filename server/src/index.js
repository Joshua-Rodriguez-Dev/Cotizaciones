import { config } from './config.js';
import { app } from './app.js';

app.listen(config.puerto, () => {
  console.log(`API escuchando en http://localhost:${config.puerto}`);
});
