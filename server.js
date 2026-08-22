const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

const EmpresaSchema = new mongoose.Schema({
  nombre: { type: String, required: true },
  sector: { type: String, required: true },
  pais: { type: String, required: true }
});
const Empresa = mongoose.model('Empresa', EmpresaSchema);

const EmpleadoSchema = new mongoose.Schema({
  nombre: { type: String, required: true },
  puesto: { type: String, required: true },
  salario: { type: Number, required: true },
  empresaId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Empresa',
    required: true
  }
});
const Empleado = mongoose.model('Empleado', EmpleadoSchema);

app.post('/api/seed', async (req, res) => {
  try {
    await Empleado.deleteMany({});
    await Empresa.deleteMany({});

    const empresas = await Empresa.insertMany([
      { nombre: "Tech Innovators", sector: "Tecnología", pais: "El Salvador" },
      { nombre: "Pixel Studio", sector: "Diseño", pais: "México" }
    ]);

    const techId = empresas[0]._id;
    const pixelId = empresas[1]._id;

    const empleadosSemilla = [
      { nombre: "Carlos Silva", puesto: "Developer", salario: 3500, empresaId: techId },
      { nombre: "Ana Martínez", puesto: "Developer", salario: 4200, empresaId: techId },
      { nombre: "Laura Torres", puesto: "Developer", salario: 2800, empresaId: techId },
      { nombre: "Pedro Gómez", puesto: "Designer", salario: 3100, empresaId: pixelId },
      { nombre: "Sofía Ruiz", puesto: "Designer", salario: 3900, empresaId: pixelId },
      { nombre: "Miguel Ángel", puesto: "Manager", salario: 5500, empresaId: techId },
      { nombre: "Elena Rostova", puesto: "Manager", salario: 6200, empresaId: pixelId }
    ];
    const datosInsertados = await Empleado.insertMany(empleadosSemilla);

    res.status(201).json({
      success: true,
      message: "Base de datos poblada con éxito con Empresas y Empleados",
      empresasCreadas: empresas.length,
      empleadosCreados: datosInsertados.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error al insertar los datos semilla",
      error: error.message
    });
  }
});

app.get('/api/estadisticas-salario', async (req, res) => {
  try {
    const salarioMinimo = parseFloat(req.query.min) || 0;

    const pipeline = [
      {
        $match: {
          salario: { $gt: salarioMinimo }
        }
      },

      {
        $lookup: {
          from: "empresas",
          localField: "empresaId",
          foreignField: "_id",
          as: "datosEmpresa"
        }
      },

      {
        $unwind: "$datosEmpresa"
      },

      {
        $group: {
          _id: "$puesto",
          promedioSalario: { $avg: "$salario" },
          totalEmpleados: { $sum: 1 },
          empresasInvolucradas: { $addToSet: "$datosEmpresa.nombre" }
        }
      },

      {
        $sort: {
          promedioSalario: -1
        }
      }
    ];

    const estadisticas = await Empleado.aggregate(pipeline);

    res.status(200).json({
      success: true,
      data: estadisticas
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error en el pipeline analítico con lookup",
      error: error.message
    });
  }
});

const MONGO_URI = 'mongodb://camposrecinos10_db_user:ACR2510@ac-22jq50n-shard-00-00.6csnzru.mongodb.net:27017,ac-22jq50n-shard-00-01.6csnzru.mongodb.net:27017,ac-22jq50n-shard-00-02.6csnzru.mongodb.net:27017/practica20260821?ssl=true&replicaSet=atlas-npg020-shard-0&authSource=admin&appName=Cluster0';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Conectado exitosamente a MongoDB');
    app.listen(3000, () => {
      console.log('Servidor Express ejecutándose en http://localhost:3000');
    });
  })
  .catch(err => {
    console.error('Error crítico de conexión a la base de datos:', err.message);
  });