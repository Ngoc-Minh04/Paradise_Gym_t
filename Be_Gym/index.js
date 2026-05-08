import app from './src/app.js';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`
🚀 Server đang chạy tại: http://localhost:${PORT}
Environment: ${process.env.NODE_ENV || 'development'}
    `);
});
