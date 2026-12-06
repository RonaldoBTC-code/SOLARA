# SOLARA

Tienda web de protección solar con lectura del índice UV y registro de suscripciones.

- [Storefront y ejecución local](apps/storefront/README.md)
- [Configuración de Supabase y Lovable](docs/LOVABLE-SUPABASE.md)
- [Catálogo y comprobación de Dropi Ecuador](docs/DROPI.md)
- [Migraciones de Supabase](supabase/migrations)

GitHub Actions instala las dependencias del lockfile, ejecuta ESLint y compila el storefront en cada push y pull request a `main`. La validación funciona sin credenciales de Supabase.
