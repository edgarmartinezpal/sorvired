import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import { green, yellow } from "colorette";

/**
 * CONFIGURACIÓN DE LA BASE DE DATOS
 * Este módulo se encarga de establecer la conexión con MongoDB Atlas o una instancia local
 * utilizando Mongoose. La URI se obtiene de las variables de entorno.
 */
const conectarBD = async () => {
  try {
    // Intento de conexión con la URI de MONGO_URI definida en el .env
    const conn = await mongoose.connect(process.env.MONGO_URI);

    // Log informativo con colores para confirmar que la base de datos está lista
    console.log(green(`✅ Conexión establecida con MongoDB en: ${yellow(conn.connection.host)} `));
  } catch (error) {
    // En caso de fallo, se muestra el error en consola para depuración
    console.error("❌ Error al conectar con la base de datos:", error.message);
    process.exit(1); // Finalizar el proceso si la base de datos es crítica
  }
};

export default conectarBD;