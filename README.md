# Ignite Youth Church

Aplicación web progresiva orientada a jóvenes, con recursos y herramientas para acompañar el aprendizaje y la vida espiritual.

> Proyecto personal/académico en desarrollo. Este repositorio documenta su implementación y evolución.

## Descripción

Ignite Youth Church reúne contenido y funcionalidades digitales para una comunidad juvenil. El proyecto busca ofrecer una experiencia accesible desde dispositivos móviles y escritorio, con una interfaz adaptable.

## Tecnologías

- **Frontend:** React 19
- **Herramientas de desarrollo:** Vite 7 y TypeScript
- **Servicios:** Firebase
- **Gráficas:** Recharts
- **Iconografía:** Lucide React

## Funcionalidades y alcance

El alcance funcional puede evolucionar conforme avanza el desarrollo. Entre los componentes previstos para la aplicación se encuentran:

- Experiencia web adaptable a móviles y computadoras.
- Recursos de contenido bíblico y aprendizaje.
- Integración con servicios de Firebase.
- Componentes visuales para presentar información y progreso.

## Requisitos

- Node.js
- npm
- Credenciales de los servicios externos que utilice la aplicación

## Instalación local

1. Clona el repositorio:

   ```bash
   git clone https://github.com/JosueDaniel30/young-people-with-Christ.git
   cd young-people-with-Christ
   ```

2. Instala las dependencias:

   ```bash
   npm install
   ```

3. Configura las variables de entorno requeridas por la aplicación en un archivo `.env.local`. No subas claves privadas ni credenciales al repositorio.

4. Inicia el servidor de desarrollo:

   ```bash
   npm run dev
   ```

5. Genera una compilación de producción:

   ```bash
   npm run build
   ```

## Scripts disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor local |
| `npm run build` | Genera la compilación de producción |
| `npm run preview` | Previsualiza la compilación |
| `npm run lint` | Ejecuta la comprobación TypeScript configurada |

## Seguridad

- Mantén las claves API y credenciales fuera del control de versiones.
- Utiliza variables de entorno locales.
- Configura las reglas de seguridad de Firebase antes de publicar cambios.

## Autor

**Josué Daniel Marroquín Hernández**  
[GitHub: @JosueDaniel30](https://github.com/JosueDaniel30)

---

Este proyecto forma parte de mi portafolio de aprendizaje en Ingeniería en Sistemas.
