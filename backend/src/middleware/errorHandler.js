/**
 * Globaler Fehler-Handler
 * Fängt alle nicht behandelten Fehler ab
 */

function errorHandler(err, req, res, _next) {
  console.error('❌ Unbehandelter Fehler:', err.stack);

  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Ein interner Fehler ist aufgetreten'
      : err.message,
  });
}

module.exports = errorHandler;
