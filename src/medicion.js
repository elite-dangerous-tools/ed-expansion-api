const { AsyncLocalStorage } = require("node:async_hooks");
const v8 = require("node:v8");

const almacen = new AsyncLocalStorage();
const activo = process.env.MEDIR_MEMORIA === "1";

function mb(bytes) {
    return Math.round((bytes / 1024 / 1024) * 10) / 10;
}

if (activo) {
    console.log("[medicion] activa; límite de heap: " + mb(v8.getHeapStatistics().heap_size_limit) + " MB");
}

function instantanea(etiqueta) {
    if (!activo) return;

    const contexto = almacen.getStore();
    if (!contexto) return;

    const uso = process.memoryUsage();
    contexto.puntos.push({
        paso: etiqueta,
        ms: Date.now() - contexto.inicio,
        heap: mb(uso.heapUsed),
        rss: mb(uso.rss),
        externo: mb(uso.external)
    });
}

function conMedicion(req, res, next) {
    if (!activo) {
        return next();
    }

    const contexto = {
        inicio: Date.now(),
        url: req.originalUrl,
        puntos: []
    };

    return almacen.run(contexto, () => {
        instantanea("inicio");

        res.once("finish", () => {
            almacen.run(contexto, () => {
                instantanea("fin");

                let maxHeap = 0;
                let maxRss = 0;
                for (const punto of contexto.puntos) {
                    if (punto.heap > maxHeap) maxHeap = punto.heap;
                    if (punto.rss > maxRss) maxRss = punto.rss;
                }

                console.log(
                    "[medicion] " + contexto.url +
                    " | pico heap " + maxHeap + " MB" +
                    " | pico RSS " + maxRss + " MB" +
                    " | " + JSON.stringify(contexto.puntos)
                );
            });
        });

        next();
    });
}

module.exports = { activo, instantanea, conMedicion };
