const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// --- MIDDLEWARES ---
app.use(cors());
app.use(express.json()); // Permite leer el JSON que envía el ESP32

// --- CONEXIÓN A MONGODB ATLAS ---
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("✅ Conexión exitosa a MongoDB Atlas"))
  .catch(err => console.error("❌ Error crítico de conexión:", err));

// --- MODELO DE DATOS FLEXIBLE ---
// Usamos 'strict: false' para que si el ESP32 envía campos nuevos (como GPS o RTC), 
// MongoDB los guarde automáticamente sin dar error.
const TelemetriaSchema = new mongoose.Schema({
  id: String,
  // No definas más campos aquí, deja que entren solos
}, { strict: false }); // ESTO ES LO QUE PERMITE QUE ENTRE EL GPS Y RTC

const Telemetria = mongoose.model('Telemetria', TelemetriaSchema);

// --- RUTAS (Endpoints) ---

// 1. Recibir datos del ESP32 (POST)
app.post('/api/data', async (req, res) => {
  try {
    console.log("📥 Paquete recibido:", req.body);
    
    const nuevaLectura = new Telemetria(req.body);
    const resultado = await nuevaLectura.save();
    
    console.log("💾 Guardado en MongoDB ID:", resultado._id);
    res.status(201).send({ mensaje: "Dato guardado correctamente" });
  } catch (error) {
    console.error("❌ Error al procesar datos:", error);
    res.status(500).send({ error: "No se pudo guardar el dato" });
  }
});

// 2. Obtener datos para el Dashboard de React (GET)
// Devuelve los últimos 50 registros ordenados por el más reciente
app.get('/api/data', async (req, res) => {
  try {
    const datos = await Telemetria.find().sort({ _id: -1 }).limit(50);
    res.json(datos);
  } catch (error) {
    res.status(500).send({ error: "Error al obtener datos" });
  }
});

// --- INICIO DEL SERVIDOR ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor Datalogger corriendo en puerto ${PORT}`);
  console.log(`📡 Esperando datos en: http://localhost:${PORT}/api/data`);
});