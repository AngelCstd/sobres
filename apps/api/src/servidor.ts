import { crearAppConfigurada } from './arranque.js';

const PUERTO_POR_DEFECTO = 3001;
const puerto = process.env['PORT'] ?? String(PUERTO_POR_DEFECTO);

crearAppConfigurada().listen(puerto, () => {
  console.info(`API lista en http://localhost:${puerto}`);
});
