import multer from 'multer';

export function notFound(_req, res) { res.status(404).json({ message: 'Route not found' }); }

export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500, message = err.message, errors = err.fields || undefined;

  if (err instanceof multer.MulterError) {
    const tooBig = err.code === 'LIMIT_FILE_SIZE';
    status = tooBig ? 413 : 400;
    message = tooBig ? 'Photograph must be 5 MB or smaller' : 'The submitted form could not be read. Please try again.';
    errors = tooBig ? { photo: message } : undefined;
  } else if (err.type === 'entity.parse.failed') { status = 400; message = 'Malformed request body'; }
  else if (err.type === 'entity.too.large') { status = 413; message = 'Request body is too large'; }

  if (status >= 500) { console.error(err); message = 'An unexpected server error occurred'; }
  res.status(status).json({ message, ...(errors && { errors }) });
}