# Manual de CobroFácil

## 1. Qué es
App para llevar el control de dinero que te deben: clientes, montos, vencimientos y abonos. Funciona sin internet y sin cuenta; los datos viven en tu teléfono.

## 2. Para qué sirve
Freelancers, tiendas, talleres y pequeñas empresas que venden a crédito y necesitan saber quién debe, cuánto y desde cuándo, y cobrar con recordatorios por WhatsApp.

## 3. Uso
1. **Nueva deuda**: cliente, monto (obligatorios), WhatsApp con lada, concepto y fecha AAAA-MM-DD.
2. **Resumen superior**: por cobrar, vencido (en rojo) y cobrado.
3. **Abonos**: toca una deuda → escribe monto → "Registrar abono". Al llegar a saldo 0 pasa a "Pagadas".
4. **Recordatorio**: abre WhatsApp con mensaje listo (o la hoja de compartir si no hay número).
5. **Exportar**: comparte un CSV (abrible en Excel/Numbers).
6. **Borrar datos**: elimina todo.

## 4. Claves API
Ninguna. La app no usa servicios externos.

## 5. Preparar y publicar en App Store (paso a paso)
**Requisitos**: Mac o no (EAS compila en la nube), cuenta Apple Developer (99 USD/año), Node.js 18+.
1. `npm install -g eas-cli` y dentro de la carpeta: `npm install`, luego `npx expo install --fix`.
2. Prueba: `npx expo start` y escanea con Expo Go en tu iPhone.
3. Edita `app.json`: cambia `com.TUNOMBRE.cobrofacil` por tu identificador único (ej. `mx.tudominio.cobrofacil`).
4. Agrega `assets/icon.png` (1024x1024, sin transparencia).
5. `eas login` → `eas build:configure` → `eas build -p ios --profile production` (te pedirá tu Apple ID; EAS crea certificados).
6. En App Store Connect crea la app (mismo Bundle ID). Luego `eas submit -p ios`.
7. Ficha de la tienda: nombre, descripción, palabras clave, capturas de iPhone 6.7" y 6.5", categoría Finanzas/Negocios, clasificación de edad 4+.
8. **Privacidad**: sube `PRIVACIDAD.md` a una URL pública (GitHub Pages o tu sitio) y pégala. En "Privacidad de la app" elige "No se recopilan datos".
9. Envía a revisión (1–3 días normalmente).