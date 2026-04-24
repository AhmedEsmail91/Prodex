export const apiKeyMiddleware = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
//   "CIjQGkJmlHcLnVhssOEPpTfdAnjtutSzVKCZ4ZCAITNxhiuoiCp8bVjMKQo4ER4BbyUPevNJ9ot" -> DecodedKey
  const decodedApiKey = Buffer.from(apiKey, 'base64').toString('utf-8');
    if (!decodedApiKey || decodedApiKey !== process.env.API_KEY) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
    next();
};