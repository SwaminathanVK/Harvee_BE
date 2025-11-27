import express from 'express';
import dotenv from 'dotenv';
import ConnectDB from './Database/Config.js';
import errorHandler from './Middlewares/errorHandler.js';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './Routers/auth.js';
import userRoutes from './Routers/user.js';


dotenv.config();
const app = express();

app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve uploads statically
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


app.use('/uploads', (req, res, next) => {
    // allow the Vite dev server origin (frontend)
    res.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
    // allow cross-origin embedding of this resource
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    // optional: permit credentials if needed
    // res.setHeader('Access-Control-Allow-Credentials', 'true');
    next();
  }, express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

// Health
app.get('/health', (req, res) => res.json({ ok: true }));

ConnectDB();

const allowed = [
    'http://localhost:5173',
    'https://your-netlify-site.netlify.app' // <- replace with your Netlify URL
];

app.use(cors({
    origin: function(origin, callback){
      // allow requests with no origin (e.g. curl, mobile apps)
      if(!origin) return callback(null, true);
      if(allowed.indexOf(origin) === -1){
        const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
        return callback(new Error(msg), false);
      }
      return callback(null, true);
    },
    credentials: true,
    methods: ['GET','POST','PUT','DELETE','OPTIONS']
  }));

const port = process.env.PORT || 3000;

app.use(errorHandler);


app.listen(port,()=>{
    console.log(`server is running on port ${port}`)
});

export default app;