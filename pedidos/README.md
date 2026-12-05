# Pedidos de Fragola

La carta se abre en pedidos/index.html y la bandeja en Pedidos web del sistema interno. El cierre mostrado suma únicamente los potes de pedidos web entregados durante el día calendario de Buenos Aires. No incluye costo de envío ni cobros y todavía no está conectado con una planilla contable.

## Activación

En el proyecto Firebase existente, configurar en Firestore el documento tiendaPublica/menu con sizes (lista de mapas con label, price en pesos enteros y max de gustos), flavors (lista de nombres disponibles) y phone (WhatsApp internacional, solo dígitos). sabores.json contiene los gustos del sistema de cámara como referencia. Publicar únicamente precios y disponibilidad confirmados.

Desde pedidos/functions instalar las dependencias con npm install. Desde pedidos ejecutar firebase deploy --only functions:fragola-pedidos --project ID_DEL_PROYECTO con acceso del dueño y facturación habilitada. La función comprueba el precio y el rol en el servidor. Antes de habilitar la tienda, verificar que las reglas vigentes impidan a clientes escribir en pedidosWeb, tiendaPublica y usuarios/roles (colección users) o leer pedidos ajenos. Las escrituras de pedidos pasan por la función. Verificar también límites de uso para la recepción pública.

Servir el repositorio por HTTPS. Probar un pedido, un reintento, una cancelación y una entrega desde la tablet. El demo descargable usa datos locales y precios ilustrativos.
