# Gym Control DUO

PWA de entrenamiento en casa para dos perfiles. GitHub Pages sirve la app estática desde la raíz de `main` bajo `/gym-control/`.

## Uso

- **Entrenar** muestra cuatro sesiones y tres días de descanso por perfil. Marcá cada serie para iniciar el cronómetro. Podés guardar una sesión parcial. La carga registrada corresponde al total en libras. El cronómetro usa la hora de finalización para mantener la cuenta tras cambiar de pantalla o recargar. Los avisos de sonido y vibración dependen del navegador y de que la app se mantenga activa.
- **Progreso** muestra sesiones, series y mediciones por perfil. **Coach** incluye evaluación de recuperación, calculadora de discos simétricos, respaldo y sincronización opcional. Las sugerencias de aumento requieren dos fechas de entrenamiento comparables y recuperación reciente. La aplicación excluye la prescripción de rehabilitación. El plan de Ali incluye hip thrust con la opción de puente en el piso y un selector opcional para el rodillo de extensión de piernas. Consultá el manual de la banca para confirmar cada uso.
- **Comidas** muestra un calendario por fecha con dos menús semanales que alternan, tres comidas repetidas de lunes a viernes, cantidades para preparar 10 porciones por receta, porciones por perfil y totales calculados por receta. La lista de compras se reinicia sin mover las fechas del menú. El agua y los frescos sin azúcar son opciones compartidas. El calendario marca el batido de proteína como opcional y muestra la frecuencia de la creatina para quienes ya decidieron tomarla. Son estimaciones con alimentos genéricos. La lista suma los gramos de porción comestible para ambas personas. Los pesos marcados como cocidos o escurridos se ajustan en la tienda según rendimiento. Los cálculos no fijan un déficit energético clínico ni consideran alergias.
- La primera visita requiere conexión. Después de verificar que se instaló el service worker, se pueden consultar rutinas, reproducir secuencias y registrar datos sin red. Para activar una nueva versión, cerrá las pestañas de esta app y volvé a abrirla.

## Datos y migración

La actualización conserva la clave `gym-duo-v1`, incluidos registros, mediciones y borradores. Las cargas nuevas y anteriores se muestran en libras, manteniendo la representación histórica en almacenamiento. En el mismo origen, se buscan las claves antiguas conocidas y se importan las mediciones y el historial que tienen estructura recuperable. Los ejercicios sin registro numérico y otros formatos antiguos permanecen en el archivo del respaldo, sin inventar fechas, unidades ni resultados. Al cambiar de origen se necesita un respaldo. Exportá uno antes de reinstalar o limpiar los datos del navegador.

El selector local de perfiles está pensado para un dispositivo de confianza. Exportar genera un JSON privado sin cifrado. Nunca lo adjuntés a un issue o pull request.

## Sincronización con Supabase

1. En un proyecto Supabase administrado por ustedes, ejecutá `supabase/schema.sql` en el SQL Editor.
2. Creá y confirmá dos cuentas distintas en Authentication. Cada cuenta queda vinculada a un perfil con la primera sincronización.
3. En **Coach → Conectar cuenta**, usá la URL `https://<proyecto>.supabase.co`, la clave **publicable** y el correo y contraseña de ese perfil. Repetí en el segundo dispositivo.
4. Para aceptar el despliegue, usá datos ficticios. Registrá una sesión y una medición en cada dispositivo, probá una escritura sin conexión y comprobá su llegada al reconectar. Confirmá que la segunda cuenta tiene un historial independiente.

El cliente usa HTTPS, guarda los tokens en memoria y vincula cada perfil local con la cuenta autenticada. La base aplica control de acceso por fila y combina registros creados en otros dispositivos mediante escrituras con versión. Se sincronizan las sesiones, evaluaciones y mediciones. Borradores, cronómetro, compras y el archivo bruto de versiones anteriores permanecen locales. Al cerrar o recargar la página se debe volver a iniciar sesión. La app conserva registros locales al cerrar sesión.

## Pruebas

```sh
npm ci
npm test
npx playwright install chromium
npm run test:browser
npm run serve
```

Servidor de prueba en `http://127.0.0.1:3173/gym-control/`. `CHROMIUM_PATH` permite usar el Chromium del sistema. `TEST_BROWSER=webkit` selecciona WebKit si está instalado y tiene sus dependencias.

Las pruebas ejecutan PostgreSQL con PGlite para validar RLS, permisos y control de versión. Playwright verifica la app con dos navegadores aislados y un servicio de sincronización simulado. El comportamiento del servidor alojado requiere la prueba de aceptación anterior. Para publicar una actualización, incrementá el identificador de caché en `sw.js`, ejecutá ambas suites y comprobá en el dominio de Pages la nueva versión, la migración desde la anterior y una recarga sin conexión.

## Referencias y licencias

- [Hevy](https://help.hevyapp.com/hc/en-us/articles/35385404949143-Rest-Timer-Default-Rest-Timer-How-to-Add-Adjust-Volume-and-Sound) y [Strong](https://help.strongapp.io/article/229-my-first-workout) estudiados para registro por serie y descanso automático. [Strong](https://help.strongapp.io/article/237-about-exercise-detail) también inspira el historial por ejercicio.
- [Fitbod](https://help.fitbod.me/hc/en-us/articles/360004429814-How-Fitbod-Creates-Your-Workout) para uso de equipo, historial y recuperación en las recomendaciones. [JEFIT](https://www.jefit.com/) para calendario, técnica y progresión.
- Las demostraciones son secuencias de dos fotografías reales. La referencia fija del repositorio y la licencia Unlicense están en [assets/demo](assets/demo/). Cada ejercicio enlaza a las fotos originales. Cuando la foto muestra una variante, la pantalla lo indica.
- Valores nutricionales de referencia comparables con [USDA FoodData Central](https://fdc.nal.usda.gov/). [USDA FSIS](https://ask.fsis.usda.gov/article/How-do-I-handle-leftovers-safely) para conservación y [NIH ODS](https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/) para orientación de suplementos.

Las imágenes de los platos son referencias de Wikimedia Commons. [Autores, licencias y modificaciones](assets/food/README.md).

Cada perfil tiene dos rutinas alternadas. DUO revisa el cambio de bloque al
acumular 24 días distintos con sesiones completas. Si tres de los últimos
cuatro días muestran repetidamente series cerca del fallo, mantiene el bloque
y vuelve a revisar tras cada sesión completa. Un borrador conserva el bloque
en que se empezó. Las sesiones nuevas parten de tres series por ejercicio, con
dos cuando hay fatiga alta y en el sábado ligero de Yurán.

En la sesión guiada, dos resultados comparables a la misma carga y con al menos
dos repeticiones en reserva permiten sugerir una repetición adicional dentro
del rango. Las cargas se confirman manualmente. La tendencia de cintura
compara las dos fechas más recientes con mediciones.

La portada de Ali usa una imagen generada de una atleta. Las demostraciones de técnica conservan sus propias fuentes.

En Progreso, el resumen agrupa los últimos 28 días en cuatro semanas consecutivas y compara mediciones y series principales. Las medidas adicionales son opcionales. **Recordar sesión** conserva el token de renovación por perfil en el navegador del dispositivo. Las contraseñas se usan solo para conectar. Cerrar sesión elimina el token guardado y solicita revocar la sesión activa cuando hay conexión.

## Balanza Bluetooth en Android

En la aplicación Android, abrí **Progreso → Pesarte como** y verificá el nombre
del perfil. Permití el acceso a dispositivos cercanos (ubicación en Android 8
a 11) y subite a la balanza Yoda1. El peso estable se registra en kg de forma
automática. Un peso idéntico para la misma fecha se guarda una sola vez. En
**Coach** podés iniciar sesión con tu cuenta de DUO para recuperar tus
registros sincronizados.

En **Progreso → Cuándo pesarte y cómo recordarlo** está el evento de
calendario recurrente. Importalo una vez y ajustá el horario en el calendario.
El promedio de los últimos siete días usa un dato por fecha y se compara con
los siete días anteriores cuando hay registros en ambos períodos.

El lector escucha anuncios BLE de la Yoda1 en primer plano. Usa exclusivamente
lecturas estables conocidas del [formato OKOK Chipsea C0](https://blescalesync.dev/guide/supported-scales).
El nombre anunciado no identifica de forma exclusiva la balanza física.
Usá la lectura cerca de tu balanza y compará el valor con su pantalla.
La sesión de OKOK no se usa para leer ni transferir el peso.
La PWA en el navegador conserva la opción de registrar medidas manualmente.

Para compilar en Linux, prepará un JDK 17 o posterior, Android Platform 35 y
Build Tools 35. Indicá las rutas de `android.jar` en `ANDROID_JAR` y de Build
Tools en `ANDROID_BUILD_TOOLS`, y ejecutá `android/build.sh`. El resultado se
firma fuera del repositorio. Conservá la misma clave de firma para publicar
actualizaciones que Android pueda instalar sobre la versión anterior.

## Sesión guiada

En **Entrenar**, la tarjeta **Siguiente serie** toma como referencia la carga
registrada y permite confirmar la serie con sus repeticiones y reserva. En
plancha, el cronómetro registra los segundos transcurridos hasta el objetivo.
En plancha lateral cronometra ambos lados y propone el tiempo más corto.
Confirmar la serie inicia un descanso separado.

Las medidas antiguas tomadas con cordón siguen en el historial, marcadas como aproximadas.

**Coach → Buscar y actualizar** permite comprobar una nueva versión web.
DUO también busca cambios al recuperar conexión o volver a primer plano.
Cuando la interfaz cambia en medio de una sesión o medición, el aviso deja
elegir cuándo recargar. La actualización usa los mismos registros.
