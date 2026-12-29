# Cuidadito

App para llevar gastos y vencimientos, con un calendario que muestra qué hay que pagar cada día.

- Se instala en iPhone y Android desde el navegador y abre sin internet.
- Los datos se guardan en el teléfono. Con una cuenta (mail y clave) también quedan en la nube y se ven en todos los teléfonos.
- Avisa lo que vence aunque esté cerrada, para quien tiene cuenta y activa los avisos.

## Carpetas

- `docs/`: la app lista, que es lo que publica GitHub Pages.
- `docs/web/`: la página que presenta la app.
- `codigo/`: el código con el que se arma.
- `codigo/web/`: la página que presenta la app (`python3 web/armar.py CARPETA_CON_QRCODE`).
- `codigo/nube/`: la base de datos y las funciones del servidor, en Supabase.

## Armarla de nuevo

Los íconos salen de los paquetes de npm `lucide-static` y `simple-icons`.

```bash
cd codigo
python3 iconos-app.py CARPETA_CON_LOS_PAQUETES
python3 armar.py
node iconos.js
```

## La nube

`codigo/nube.json` dice a qué proyecto de Supabase se conecta. La llave que tiene es la pública: no da acceso a los datos de nadie. Si se deja `{}`, la app funciona solo en el teléfono.

Para armarla en un proyecto nuevo:

1. Correr `esquema.sql` y `archivos.sql`.
2. Guardar la dirección del proyecto: `insert into pesito.claves values ('url', 'https://PROYECTO.supabase.co')`.
3. Correr `reloj.sql`, que revisa a cada hora si hay algo para avisar.
4. Subir las funciones `cuenta` y `avisar` sin verificación de JWT, porque cada una revisa los permisos por su cuenta.
5. En Authentication, URL Configuration, poner la dirección de la app, para que funcione el mail de clave olvidada.

Cada persona llega solo a lo suyo: las tablas no están publicadas y las funciones filtran por quien entró.
