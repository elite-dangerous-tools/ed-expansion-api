require("dotenv").config();

const { sistemas_alcance } = require("./src/sistemas_alcance");
const { productos } = require("./src/productos");
const { distancia_trailblazer } = require("./src/distancia_trailblazer");
const { estaciones } = require("./src/estaciones");
const { beneficio } = require("./src/beneficio");
const { conMedicion } = require("./src/medicion");

const cors = require("cors");
const express = require("express");
const app = express();

const port = process.env.PORT || 5000;

// Permitimos CORS de sitios nuestros
const allowedOrigins = ["http://localhost:4000", "https://elite-dangerous-tools.github.io", "https://storm-seekers.gitlab.io"];
app.use(cors({ origin: allowedOrigins }));
app.use(conMedicion);

// Programa una tarea para que se ejecute todos los días a las 6 a.m.
// cron.schedule(
//     "0 6 * * *",
//     () => {
//         descargar_estaciones(undefined, undefined, true);
//     },
//     {
//         timezone: "Europe/Madrid"
//     }
// );

// Ruta de inicio
app.get("/", (req, res) => {
    return res.status(200).send({
        message: "¡Bienvenido a la API REST!"
    });
});

app.get("/api/sistemas_alcance", sistemas_alcance);
app.get("/api/distancia_trailblazer", distancia_trailblazer);
app.get("/api/productos", productos);
app.get("/api/estaciones", estaciones);
app.get("/api/beneficio", beneficio);

const server = app.listen(port, () => {
    console.log(`Servidor corriendo en http://localhost:${port}`);
});

// Cierre ordenado: docker stop / compose restart envían SIGTERM.
// Esperamos a que terminen las peticiones en vuelo, con timeout de seguridad.
process.on("SIGTERM", () => {
    console.log("SIGTERM recibido, cerrando servidor...");
    server.close(() => {
        console.log("Servidor cerrado, saliendo.");
        process.exit(0);
    });
    setTimeout(() => {
        console.log("Timeout al cerrar, saliendo forzosamente.");
        process.exit(1);
    }, 8000).unref();
});

module.exports = app;
