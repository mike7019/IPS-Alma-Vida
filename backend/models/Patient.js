const db = require('../config/database');

class Patient {
  // Obtener todos los pacientes
  static async findAll(filters = {}) {
    try {
      let query = 'SELECT * FROM vista_pacientes_completa WHERE 1=1';
      const params = [];

      // Aplicar filtros
      if (filters.busqueda) {
        query += ' AND (nombre_completo LIKE ? OR numero_documento LIKE ? OR empresa_solicitante LIKE ?)';
        const searchTerm = `%${filters.busqueda}%`;
        params.push(searchTerm, searchTerm, searchTerm);
      }

      if (filters.estado) {
        query += ' AND estado = ?';
        params.push(filters.estado);
      }

      if (filters.fecha_desde) {
        query += ' AND fecha_examen >= ?';
        params.push(filters.fecha_desde);
      }

      if (filters.fecha_hasta) {
        query += ' AND fecha_examen <= ?';
        params.push(filters.fecha_hasta);
      }

      query += ' ORDER BY fecha_examen DESC';

      const [rows] = await db.query(query, params);
      return rows;
    } catch (error) {
      throw error;
    }
  }

  // Buscar paciente por ID
  static async findById(id) {
    try {
      const [rows] = await db.query(
        'SELECT * FROM vista_pacientes_completa WHERE id = ?',
        [id]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // Buscar paciente por número de documento
  static async findByDocument(numero_documento) {
    try {
      const [rows] = await db.query(
        'SELECT * FROM pacientes WHERE numero_documento = ?',
        [numero_documento]
      );
      return rows[0] || null;
    } catch (error) {
      throw error;
    }
  }

  // Obtener el menor ID disponible (reutilizar IDs eliminados)
  static async getNextAvailableId() {
    const [[row]] = await db.query(`
      SELECT MIN(available_id) AS next_id FROM (
        -- Verificar si el ID 1 está disponible
        SELECT 1 AS available_id WHERE NOT EXISTS (SELECT 1 FROM pacientes WHERE id = 1)
        UNION ALL
        -- Encontrar huecos en la secuencia
        SELECT t1.id + 1
        FROM pacientes t1
        LEFT JOIN pacientes t2 ON t1.id + 1 = t2.id
        WHERE t2.id IS NULL
      ) AS gaps
    `);
    return row.next_id;
  }

  // Crear nuevo paciente
  static async create(patientData) {
    try {
      const {
        nombre_completo,
        tipo_documento,
        numero_documento,
        direccion,
        telefono,
        celular,
        fecha_nacimiento,
        eps,
        contacto_adicional,
        parentesco_contacto,
        tipo_examen,
        empresa_solicitante,
        fecha_examen,
        observaciones,
        usuario_registro
      } = patientData;

      // Obtener el menor ID disponible para reutilizar IDs eliminados
      const nextId = await Patient.getNextAvailableId();

      const [result] = await db.query(
        `INSERT INTO pacientes (
          id, nombre_completo, tipo_documento, numero_documento, direccion,
          telefono, celular, fecha_nacimiento, eps,
          contacto_adicional, parentesco_contacto, tipo_examen,
          empresa_solicitante, fecha_examen, observaciones, usuario_registro
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          nextId,
          nombre_completo,
          tipo_documento,
          numero_documento,
          direccion,
          telefono,
          celular,
          fecha_nacimiento,
          eps,
          contacto_adicional,
          parentesco_contacto,
          tipo_examen,
          empresa_solicitante,
          fecha_examen,
          observaciones,
          usuario_registro
        ]
      );

      return nextId;
    } catch (error) {
      throw error;
    }
  }

  // Actualizar paciente
  static async update(id, patientData) {
    try {
      const {
        nombre_completo,
        tipo_documento,
        numero_documento,
        direccion,
        telefono,
        celular,
        fecha_nacimiento,
        eps,
        contacto_adicional,
        parentesco_contacto,
        tipo_examen,
        empresa_solicitante,
        fecha_examen,
        estado,
        observaciones
      } = patientData;

      const [result] = await db.query(
        `UPDATE pacientes SET
          nombre_completo = ?,
          tipo_documento = ?,
          numero_documento = ?,
          direccion = ?,
          telefono = ?,
          celular = ?,
          fecha_nacimiento = ?,
          eps = ?,
          contacto_adicional = ?,
          parentesco_contacto = ?,
          tipo_examen = ?,
          empresa_solicitante = ?,
          fecha_examen = ?,
          estado = ?,
          observaciones = ?
        WHERE id = ?`,
        [
          nombre_completo,
          tipo_documento,
          numero_documento,
          direccion,
          telefono,
          celular,
          fecha_nacimiento,
          eps,
          contacto_adicional,
          parentesco_contacto,
          tipo_examen,
          empresa_solicitante,
          fecha_examen,
          estado,
          observaciones,
          id
        ]
      );

      return result.affectedRows > 0;
    } catch (error) {
      throw error;
    }
  }

  // Eliminar paciente
  static async delete(id) {
    try {
      const [result] = await db.query('DELETE FROM pacientes WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      throw error;
    }
  }

  // Obtener estadísticas
  static async getStats() {
    try {
      const [stats] = await db.query(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN estado = 'Pendiente' THEN 1 ELSE 0 END) as pendientes,
          SUM(CASE WHEN estado = 'Realizado' THEN 1 ELSE 0 END) as realizados,
          SUM(CASE WHEN estado = 'Cancelado' THEN 1 ELSE 0 END) as cancelados,
          SUM(CASE WHEN fecha_examen = CURDATE() THEN 1 ELSE 0 END) as hoy
        FROM pacientes
      `);
      return stats[0];
    } catch (error) {
      throw error;
    }
  }
}

module.exports = Patient;
