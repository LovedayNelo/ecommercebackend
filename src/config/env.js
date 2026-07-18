const dotenv = require('dotenv');
const path = require('path');

const environment = process.env.NODE_ENV || 'development';
const envFile = path.join(__dirname, '../../', `.env.${environment}`);
const defaultEnv = path.join(__dirname, '../../', '.env');

dotenv.config({ path: envFile, override: false });
dotenv.config({ path: defaultEnv, override: false });
