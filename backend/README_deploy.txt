Railway deployment notes:
- This backend is ready for Railway.
- Ensure these environment variables are set in Railway project settings:
  MONGODB_URL  -> MongoDB connection string (mongodb+srv://...)
  JWT_SECRET   -> Your JWT secret
  CLOUDINARY_NAME
  CLOUDINARY_API_KEY
  CLOUDINARY_API_SECRET
- Railway automatically runs `npm install` and `npm start`.
- If you need to restrict CORS to your Hostinger domain, edit server.js and replace origin: '*' with origin: 'https://yourdomain.com'
