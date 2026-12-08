require('dotenv').config()
const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')

const app = express()

const validarId = (req, res, next) => {
    if (req.params.id && !mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ mensaje: 'ID inválido' })
    }
    next()
}

// --- SEGURIDAD ---
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}))
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginOpenerPolicy: false
}))
app.use(express.json({ limit: '1mb' }))

// Después de las constantes, antes de las rutas
const sanitizar = (obj) => {
    if (typeof obj !== 'object' || !obj) return obj
    for (const key in obj) {
        if (typeof obj[key] === 'string' && obj[key].includes('$')) {
            obj[key] = obj[key].replace(/\$/g, '')
        }
        if (typeof obj[key] === 'object') {
            sanitizar(obj[key])
        }
    }
    return obj
}

app.use((req, res, next) => {
    if (req.body) req.body = sanitizar(req.body)
    next()
})

// Rate limiting global
const limiterGeneral = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: { mensaje: 'Demasiadas peticiones, intenta más tarde' }
})
app.use('/api/', limiterGeneral)

// Rate limiting estricto para auth
const limiterAuth = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    message: { mensaje: 'Demasiados intentos, espera 15 minutos' }
})

// --- MONGODB ---
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('Conectado a MongoDB'))
    .catch((error) => console.log('Error conectando a MongoDB:', error))

const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const JWT_SECRET = process.env.JWT_SECRET

// Datos demo por defecto
const datosDemoDefault = () => {
    const ahora = new Date()
    const mesActual = ahora.getMonth()
    const anioActual = ahora.getFullYear()

    const meses = [
        {
            mes: `${anioActual}-${String(mesActual + 1).padStart(2, '0')}`,
            nomina: 1500, extras: 200,
            alquiler: 400, agua: 15, luz: 35, internet: 30,
            suscripciones: 25, gasolina: 80, compra: 200,
            mascota: 50, restaurantes: 60, otros: 100,
            notas: '', presupuesto: 0
        },
        {
            mes: (() => { const d = new Date(anioActual, mesActual - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` })(),
            nomina: 1500, extras: 100,
            alquiler: 400, agua: 12, luz: 40, internet: 30,
            suscripciones: 25, gasolina: 90, compra: 200,
            mascota: 40, restaurantes: 70, otros: 90,
            notas: '', presupuesto: 0
        },
        {
            mes: (() => { const d = new Date(anioActual, mesActual - 2); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` })(),
            nomina: 1500, extras: 0,
            alquiler: 400, agua: 10, luz: 30, internet: 30,
            suscripciones: 25, gasolina: 75, compra: 180,
            mascota: 30, restaurantes: 50, otros: 80,
            notas: '', presupuesto: 0
        }
    ]

    const diaActual = ahora.getDate()

    const gastos = [
        { fecha: new Date(anioActual, mesActual, 1), concepto: 'Mercadona', cantidad: 32.50, categoria: 'compra' },
        { fecha: new Date(anioActual, mesActual, 2), concepto: 'Gasolina Repsol', cantidad: 25.00, categoria: 'gasolina' },
        { fecha: new Date(anioActual, mesActual, 3), concepto: 'Netflix', cantidad: 12.99, categoria: 'suscripciones' },
        ...(diaActual >= 5 ? [{ fecha: new Date(anioActual, mesActual, 5), concepto: 'Café con amigos', cantidad: 8.50, categoria: 'restaurantes' }] : []),
        ...(diaActual >= 6 ? [{ fecha: new Date(anioActual, mesActual, 6), concepto: 'Farmacia', cantidad: 12.80, categoria: 'otros' }] : []),
        ...(diaActual >= 8 ? [{ fecha: new Date(anioActual, mesActual, 8), concepto: 'Lidl', cantidad: 28.40, categoria: 'compra' }] : []),
        ...(diaActual >= 10 ? [{ fecha: new Date(anioActual, mesActual, 10), concepto: 'Veterinario', cantidad: 35.00, categoria: 'mascota' }] : []),
        ...(diaActual >= 12 ? [{ fecha: new Date(anioActual, mesActual, 12), concepto: 'Gasolina BP', cantidad: 30.00, categoria: 'gasolina' }] : []),
        ...(diaActual >= 14 ? [{ fecha: new Date(anioActual, mesActual, 14), concepto: 'Mercadona', cantidad: 41.20, categoria: 'compra' }] : []),
        ...(diaActual >= 15 ? [{ fecha: new Date(anioActual, mesActual, 15), concepto: 'Alquiler marzo', cantidad: 400.00, categoria: 'alquiler' }] : []),
        ...(diaActual >= 17 ? [{ fecha: new Date(anioActual, mesActual, 17), concepto: 'Cena cumpleaños', cantidad: 38.00, categoria: 'restaurantes' }] : []),
        ...(diaActual >= 19 ? [{ fecha: new Date(anioActual, mesActual, 19), concepto: 'Spotify', cantidad: 9.99, categoria: 'suscripciones' }] : []),
        ...(diaActual >= 21 ? [{ fecha: new Date(anioActual, mesActual, 21), concepto: 'Carrefour', cantidad: 35.60, categoria: 'compra' }] : []),
        ...(diaActual >= 23 ? [{ fecha: new Date(anioActual, mesActual, 23), concepto: 'Gasolina Cepsa', cantidad: 28.00, categoria: 'gasolina' }] : []),
        ...(diaActual >= 25 ? [{ fecha: new Date(anioActual, mesActual, 25), concepto: 'Comida mascota', cantidad: 22.50, categoria: 'mascota' }] : []),
        ...(diaActual >= 27 ? [{ fecha: new Date(anioActual, mesActual, 27), concepto: 'Lidl', cantidad: 26.30, categoria: 'compra' }] : []),
        ...(diaActual >= 29 ? [{ fecha: new Date(anioActual, mesActual, 29), concepto: 'Pizza viernes', cantidad: 15.90, categoria: 'restaurantes' }] : []),
        ...(diaActual >= 16 ? [{ fecha: new Date(anioActual, mesActual, 16), concepto: 'Peluquería', cantidad: 25.00, categoria: 'otros' }] : []),
        ...(diaActual >= 24 ? [{ fecha: new Date(anioActual, mesActual, 24), concepto: 'Regalo cumple', cantidad: 30.00, categoria: 'otros' }] : []),
        ...(diaActual >= 28 ? [{ fecha: new Date(anioActual, mesActual, 28), concepto: 'Tintorería', cantidad: 15.00, categoria: 'otros' }] : []),
        { fecha: new Date(anioActual, mesActual - 1, 1), concepto: 'Alquiler', cantidad: 400.00, categoria: 'alquiler' },
        { fecha: new Date(anioActual, mesActual - 1, 1), concepto: 'Spotify', cantidad: 9.99, categoria: 'suscripciones' },
        { fecha: new Date(anioActual, mesActual - 1, 2), concepto: 'Netflix', cantidad: 12.99, categoria: 'suscripciones' },
        { fecha: new Date(anioActual, mesActual - 1, 3), concepto: 'Carrefour', cantidad: 45.30, categoria: 'compra' },
        { fecha: new Date(anioActual, mesActual - 1, 5), concepto: 'Gasolina Repsol', cantidad: 42.00, categoria: 'gasolina' },
        { fecha: new Date(anioActual, mesActual - 1, 8), concepto: 'Burger King', cantidad: 18.90, categoria: 'restaurantes' },
        { fecha: new Date(anioActual, mesActual - 1, 10), concepto: 'Mercadona', cantidad: 38.70, categoria: 'compra' },
        { fecha: new Date(anioActual, mesActual - 1, 12), concepto: 'Gasolina BP', cantidad: 35.00, categoria: 'gasolina' },
        { fecha: new Date(anioActual, mesActual - 1, 14), concepto: 'Peluquería canina', cantidad: 25.00, categoria: 'mascota' },
        { fecha: new Date(anioActual, mesActual - 1, 17), concepto: 'Lidl', cantidad: 52.40, categoria: 'compra' },
        { fecha: new Date(anioActual, mesActual - 1, 19), concepto: 'Cena San Valentín', cantidad: 48.00, categoria: 'restaurantes' },
        { fecha: new Date(anioActual, mesActual - 1, 21), concepto: 'Farmacia', cantidad: 15.60, categoria: 'otros' },
        { fecha: new Date(anioActual, mesActual - 1, 23), concepto: 'Gasolina Cepsa', cantidad: 28.00, categoria: 'gasolina' },
        { fecha: new Date(anioActual, mesActual - 1, 25), concepto: 'Mercadona', cantidad: 33.20, categoria: 'compra' },
        { fecha: new Date(anioActual, mesActual - 1, 28), concepto: 'Comida mascota', cantidad: 18.50, categoria: 'mascota' },
        { fecha: new Date(anioActual, mesActual - 1, 7), concepto: 'Peluquería', cantidad: 25.00, categoria: 'otros' },
        { fecha: new Date(anioActual, mesActual - 1, 16), concepto: 'Papelería', cantidad: 12.50, categoria: 'otros' },
        { fecha: new Date(anioActual, mesActual - 1, 26), concepto: 'Regalo', cantidad: 35.00, categoria: 'otros' },
        { fecha: new Date(anioActual, mesActual - 2, 1), concepto: 'Alquiler', cantidad: 400.00, categoria: 'alquiler' },
        { fecha: new Date(anioActual, mesActual - 2, 1), concepto: 'Netflix', cantidad: 12.99, categoria: 'suscripciones' },
        { fecha: new Date(anioActual, mesActual - 2, 2), concepto: 'Spotify', cantidad: 9.99, categoria: 'suscripciones' },
        { fecha: new Date(anioActual, mesActual - 2, 4), concepto: 'Mercadona', cantidad: 41.50, categoria: 'compra' },
        { fecha: new Date(anioActual, mesActual - 2, 6), concepto: 'Gasolina Cepsa', cantidad: 38.00, categoria: 'gasolina' },
        { fecha: new Date(anioActual, mesActual - 2, 9), concepto: 'Pizzería Roma', cantidad: 24.50, categoria: 'restaurantes' },
        { fecha: new Date(anioActual, mesActual - 2, 11), concepto: 'Lidl', cantidad: 29.80, categoria: 'compra' },
        { fecha: new Date(anioActual, mesActual - 2, 13), concepto: 'Gasolina Repsol', cantidad: 30.00, categoria: 'gasolina' },
        { fecha: new Date(anioActual, mesActual - 2, 16), concepto: 'Veterinario', cantidad: 28.00, categoria: 'mascota' },
        { fecha: new Date(anioActual, mesActual - 2, 18), concepto: 'Carrefour', cantidad: 36.90, categoria: 'compra' },
        { fecha: new Date(anioActual, mesActual - 2, 20), concepto: 'Kebab', cantidad: 9.50, categoria: 'restaurantes' },
        { fecha: new Date(anioActual, mesActual - 2, 22), concepto: 'Amazon', cantidad: 19.99, categoria: 'otros' },
        { fecha: new Date(anioActual, mesActual - 2, 25), concepto: 'Mercadona', cantidad: 44.20, categoria: 'compra' },
        { fecha: new Date(anioActual, mesActual - 2, 28), concepto: 'Gasolina BP', cantidad: 25.00, categoria: 'gasolina' },
        { fecha: new Date(anioActual, mesActual - 2, 7), concepto: 'Peluquería', cantidad: 25.00, categoria: 'otros' },
        { fecha: new Date(anioActual, mesActual - 2, 15), concepto: 'Zapatillas deporte', cantidad: 29.99, categoria: 'otros' }
    ]

    return { meses, gastos }
}

// --- MODELOS ---

const usuarioSchema = new mongoose.Schema({
    nombre: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
})

const Usuario = mongoose.model('Usuario', usuarioSchema)

const mesSchema = new mongoose.Schema({
    mes: { type: String, required: true },
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
    nomina: { type: Number, default: 0 },
    extras: { type: Number, default: 0 },
    alquiler: { type: Number, default: 0 },
    agua: { type: Number, default: 0 },
    luz: { type: Number, default: 0 },
    internet: { type: Number, default: 0 },
    suscripciones: { type: Number, default: 0 },
    gasolina: { type: Number, default: 0 },
    compra: { type: Number, default: 0 },
    mascota: { type: Number, default: 0 },
    restaurantes: { type: Number, default: 0 },
    otros: { type: Number, default: 0 },
    notas: { type: String, default: '' },
    presupuesto: { type: Number, default: 0 }
})

const Mes = mongoose.model('Mes', mesSchema)

const gastoSchema = new mongoose.Schema({
    fecha: { type: Date, required: true },
    concepto: { type: String, required: true },
    cantidad: { type: Number, required: true },
    categoria: { type: String, required: true },
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true }
})

const Gasto = mongoose.model('Gasto', gastoSchema)

// --- MIDDLEWARE AUTH ---

const verificarToken = (req, res, next) => {
    const header = req.headers.authorization
    if (!header) return res.status(401).json({ mensaje: 'No autorizado' })

    const token = header.split(' ')[1]
    if (!token) return res.status(401).json({ mensaje: 'Token inválido' })

    try {
        const decoded = jwt.verify(token, JWT_SECRET)
        req.usuarioId = decoded.id
        next()
    } catch (error) {
        return res.status(401).json({ mensaje: 'Token expirado o inválido' })
    }
}

// Campos permitidos para actualizar meses
const camposPermitidosMes = [
    'nomina', 'extras', 'alquiler', 'agua', 'luz', 'internet',
    'suscripciones', 'gasolina', 'compra', 'mascota', 'restaurantes',
    'otros', 'notas', 'presupuesto'
]

// Campos permitidos para gastos
const categoriasPermitidas = [
    'alquiler', 'agua', 'luz', 'internet', 'suscripciones',
    'gasolina', 'compra', 'mascota', 'restaurantes', 'otros'
]

const sanitizarCamposMes = (body) => {
    const limpio = {}
    for (const campo of camposPermitidosMes) {
        if (body[campo] !== undefined) {
            if (campo === 'notas') {
                limpio[campo] = String(body[campo]).slice(0, 500)
            } else {
                const num = Number(body[campo])
                if (!isNaN(num) && num >= 0 && num <= 999999) {
                    limpio[campo] = num
                }
            }
        }
    }
    return limpio
}

// --- RUTAS AUTH ---

app.post('/api/auth/registro', limiterAuth, async (req, res) => {
    try {
        const { nombre, email, password } = req.body

        if (!nombre || !email || !password) {
            return res.status(400).json({ mensaje: 'CAMPOS_REQUERIDOS' })
        }

        if (typeof nombre !== 'string' || nombre.length > 100) {
            return res.status(400).json({ mensaje: 'Nombre inválido' })
        }

        if (typeof email !== 'string' || email.length > 200) {
            return res.status(400).json({ mensaje: 'Email inválido' })
        }

        if (password.length < 8 || password.length > 128 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
            return res.status(400).json({ mensaje: 'PASSWORD_INVALIDA' })
        }

        const existeUsuario = await Usuario.findOne({ email: email.toLowerCase() })
        if (existeUsuario) {
            return res.status(400).json({ mensaje: 'EMAIL_EXISTENTE' })
        }

        const salt = await bcrypt.genSalt(12)
        const passwordHash = await bcrypt.hash(password, salt)

        const nuevoUsuario = new Usuario({
            nombre: nombre.trim().slice(0, 100),
            email: email.toLowerCase().trim(),
            password: passwordHash
        })

        const usuarioGuardado = await nuevoUsuario.save()

        const token = jwt.sign(
            { id: usuarioGuardado._id },
            JWT_SECRET,
            { expiresIn: '30d' }
        )

        res.status(201).json({
            token,
            usuario: {
                id: usuarioGuardado._id,
                nombre: usuarioGuardado.nombre,
                email: usuarioGuardado.email,
                createdAt: usuarioGuardado.createdAt
            }
        })
    } catch (error) {
        res.status(500).json({ mensaje: 'ERROR_CREAR_CUENTA' })
    }
})

app.post('/api/auth/login', limiterAuth, async (req, res) => {
    try {
        const { email, password } = req.body

        if (!email || !password) {
            return res.status(400).json({ mensaje: 'Email y contraseña son obligatorios' })
        }

        const usuario = await Usuario.findOne({ email: email.toLowerCase() })
        if (!usuario) {
            return res.status(400).json({ mensaje: 'Email o contraseña incorrectos' })
        }

        const passwordCorrecto = await bcrypt.compare(password, usuario.password)
        if (!passwordCorrecto) {
            return res.status(400).json({ mensaje: 'Email o contraseña incorrectos' })
        }

        const token = jwt.sign(
            { id: usuario._id },
            JWT_SECRET,
            { expiresIn: '30d' }
        )

        res.json({
            token,
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                email: usuario.email,
                createdAt: usuario.createdAt
            }
        })
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al iniciar sesión' })
    }
})

app.get('/api/auth/verificar', verificarToken, async (req, res) => {
    try {
        const usuario = await Usuario.findById(req.usuarioId).select('-password')
        if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' })

        res.json({
            id: usuario._id,
            nombre: usuario.nombre,
            email: usuario.email,
            createdAt: usuario.createdAt
        })
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al verificar' })
    }
})

// --- DEMO ---

const resetearDemo = async (usuarioId) => {
    const { meses, gastos } = datosDemoDefault()
    await Mes.deleteMany({ usuario: usuarioId })
    await Gasto.deleteMany({ usuario: usuarioId })
    await Mes.insertMany(meses.map(m => ({ ...m, usuario: usuarioId })))
    await Gasto.insertMany(gastos.map(g => ({ ...g, usuario: usuarioId })))
}

app.post('/api/auth/demo', limiterAuth, async (req, res) => {
    try {
        let usuario = await Usuario.findOne({ email: 'demo@misgastos.com' })

        if (!usuario) {
            const salt = await bcrypt.genSalt(12)
            const passwordHash = await bcrypt.hash('Demo1234!', salt)

            usuario = new Usuario({
                nombre: 'Usuario Demo',
                email: 'demo@misgastos.com',
                password: passwordHash,
            })
            await usuario.save()
        }

        const token = jwt.sign(
            { id: usuario._id },
            JWT_SECRET,
            { expiresIn: '1d' }
        )

        await resetearDemo(usuario._id)

        res.json({
            token,
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                email: usuario.email,
                createdAt: new Date()
            }
        })
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al acceder como demo' })
    }
})

// --- USUARIO ---

app.get('/api/usuario/perfil', verificarToken, async (req, res) => {
    try {
        const usuario = await Usuario.findById(req.usuarioId).select('-password')
        if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' })
        res.json(usuario)
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener perfil' })
    }
})

app.put('/api/usuario/perfil', verificarToken, async (req, res) => {
    try {
        const { nombre, email } = req.body
        if (!nombre || !email) {
            return res.status(400).json({ mensaje: 'Nombre y email son obligatorios' })
        }

        if (typeof nombre !== 'string' || nombre.length > 100) {
            return res.status(400).json({ mensaje: 'Nombre inválido' })
        }

        const emailExistente = await Usuario.findOne({ email: email.toLowerCase(), _id: { $ne: req.usuarioId } })
        if (emailExistente) {
            return res.status(400).json({ mensaje: 'Ese email ya está en uso' })
        }

        const usuario = await Usuario.findByIdAndUpdate(
            req.usuarioId,
            { nombre: nombre.trim().slice(0, 100), email: email.toLowerCase().trim() },
            { new: true }
        ).select('-password')

        res.json(usuario)
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al actualizar perfil' })
    }
})

app.put('/api/usuario/password', verificarToken, async (req, res) => {
    try {
        const { passwordActual, nuevaPassword } = req.body
        if (!passwordActual || !nuevaPassword) {
            return res.status(400).json({ mensaje: 'Todos los campos son obligatorios' })
        }

        if (nuevaPassword.length < 8 || nuevaPassword.length > 128 || !/[a-zA-Z]/.test(nuevaPassword) || !/[0-9]/.test(nuevaPassword)) {
            return res.status(400).json({ mensaje: 'La nueva contraseña no cumple los requisitos' })
        }

        const usuario = await Usuario.findById(req.usuarioId)
        const passwordValida = await bcrypt.compare(passwordActual, usuario.password)
        if (!passwordValida) {
            return res.status(400).json({ mensaje: 'Contraseña actual incorrecta' })
        }

        const salt = await bcrypt.genSalt(12)
        usuario.password = await bcrypt.hash(nuevaPassword, salt)
        await usuario.save()

        res.json({ mensaje: 'Contraseña cambiada' })
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al cambiar contraseña' })
    }
})

app.delete('/api/usuario/cuenta', verificarToken, async (req, res) => {
    try {
        await Gasto.deleteMany({ usuario: req.usuarioId })
        await Mes.deleteMany({ usuario: req.usuarioId })
        await Usuario.findByIdAndDelete(req.usuarioId)
        res.json({ mensaje: 'Cuenta eliminada' })
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar cuenta' })
    }
})

// --- MESES ---

app.get('/api/meses', verificarToken, async (req, res) => {
    try {
        const filtro = { usuario: req.usuarioId }
        if (req.query.anio && /^\d{4}$/.test(req.query.anio)) {
            filtro.mes = { $regex: `^${req.query.anio}` }
        }
        const meses = await Mes.find(filtro).sort({ mes: 1 })
        res.json(meses)
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener meses' })
    }
})

app.delete('/api/meses/todos', verificarToken, async (req, res) => {
    try {
        await Mes.deleteMany({ usuario: req.usuarioId })
        res.json({ mensaje: 'Presupuestos eliminados' })
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar presupuestos' })
    }
})

app.get('/api/meses/:id', verificarToken, validarId, async (req, res) => {
    try {
        const mes = await Mes.findOne({ _id: req.params.id, usuario: req.usuarioId })
        if (!mes) return res.status(404).json({ mensaje: 'Mes no encontrado' })
        res.json(mes)
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener mes' })
    }
})

app.post('/api/meses', verificarToken, async (req, res) => {
    try {
        const mesValor = req.body.mes

        if (!mesValor || !/^\d{4}-\d{2}$/.test(mesValor)) {
            return res.status(400).json({ mensaje: 'Formato de mes inválido' })
        }

        const existente = await Mes.findOne({ mes: mesValor, usuario: req.usuarioId })
        if (existente) {
            return res.status(400).json({ mensaje: 'Ese mes ya existe' })
        }

        let datosIniciales = { mes: mesValor, usuario: req.usuarioId }

        if (req.body.copiarDe) {
            const mesOrigen = await Mes.findOne({ _id: req.body.copiarDe, usuario: req.usuarioId })
            if (mesOrigen) {
                const campos = mesOrigen.toObject()
                delete campos._id
                delete campos.__v
                delete campos.mes
                delete campos.usuario
                delete campos.notas
                datosIniciales = { ...datosIniciales, ...campos }
            }
        }

        const nuevoMes = new Mes(datosIniciales)
        const mesGuardado = await nuevoMes.save()
        res.status(201).json(mesGuardado)
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al crear mes' })
    }
})

app.post('/api/meses/importar', verificarToken, async (req, res) => {
    try {
        const { presupuestos } = req.body

        if (!Array.isArray(presupuestos) || !presupuestos.length || presupuestos.length > 120) {
            return res.status(400).json({ mensaje: 'Datos inválidos' })
        }

        const resultados = []

        for (const pres of presupuestos) {
            const { _id, __v, userId, usuario, ...datos } = pres

            if (!datos.mes || !/^\d{4}-\d{2}$/.test(datos.mes)) continue

            const existente = await Mes.findOne({ mes: datos.mes, usuario: req.usuarioId })
            if (existente) continue

            const limpio = sanitizarCamposMes(datos)
            limpio.mes = datos.mes
            limpio.usuario = req.usuarioId

            const nuevoMes = new Mes(limpio)
            const guardado = await nuevoMes.save()
            resultados.push(guardado)
        }

        res.status(201).json(resultados)
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al importar presupuestos' })
    }
})

app.patch('/api/meses/:id', verificarToken, validarId, async (req, res) => {
    try {
        const datosLimpios = sanitizarCamposMes(req.body)

        if (Object.keys(datosLimpios).length === 0) {
            return res.status(400).json({ mensaje: 'No hay campos válidos' })
        }

        const mesActualizado = await Mes.findOneAndUpdate(
            { _id: req.params.id, usuario: req.usuarioId },
            datosLimpios,
            { new: true }
        )
        if (!mesActualizado) {
            return res.status(404).json({ mensaje: 'Mes no encontrado' })
        }
        res.json(mesActualizado)
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al actualizar' })
    }
})

app.delete('/api/meses/:id', verificarToken, validarId, async (req, res) => {
    try {
        await Mes.findOneAndDelete({ _id: req.params.id, usuario: req.usuarioId })
        res.json({ mensaje: 'Mes eliminado' })
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar' })
    }
})

// --- GASTOS ---

app.get('/api/gastos', verificarToken, async (req, res) => {
    try {
        const filtro = { usuario: req.usuarioId }

        if (req.query.mes && /^\d{4}-\d{2}$/.test(req.query.mes)) {
            const [anio, num] = req.query.mes.split('-').map(Number)
            const inicio = new Date(anio, num - 1, 1)
            const fin = new Date(anio, num, 0, 23, 59, 59, 999)
            filtro.fecha = { $gte: inicio, $lte: fin }
        }

        if (req.query.categoria && categoriasPermitidas.includes(req.query.categoria)) {
            filtro.categoria = req.query.categoria
        }

        const gastos = await Gasto.find(filtro).sort({ fecha: -1 }).limit(500)
        res.json(gastos)
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener gastos' })
    }
})

app.post('/api/gastos', verificarToken, async (req, res) => {
    try {
        const { fecha, concepto, cantidad, categoria } = req.body

        if (!fecha || !concepto || cantidad === undefined || !categoria) {
            return res.status(400).json({ mensaje: 'Todos los campos son obligatorios' })
        }

        if (!categoriasPermitidas.includes(categoria)) {
            return res.status(400).json({ mensaje: 'Categoría no válida' })
        }

        const cantidadNum = Number(cantidad)
        if (isNaN(cantidadNum) || cantidadNum <= 0 || cantidadNum > 999999) {
            return res.status(400).json({ mensaje: 'Cantidad no válida' })
        }

        const nuevoGasto = new Gasto({
            fecha: new Date(fecha),
            concepto: String(concepto).trim().slice(0, 200),
            cantidad: cantidadNum,
            categoria,
            usuario: req.usuarioId
        })
        const gastoGuardado = await nuevoGasto.save()
        res.status(201).json(gastoGuardado)
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al crear gasto' })
    }
})

app.delete('/api/gastos/todos', verificarToken, async (req, res) => {
    try {
        await Gasto.deleteMany({ usuario: req.usuarioId })
        res.json({ mensaje: 'Gastos eliminados' })
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar gastos' })
    }
})

app.patch('/api/gastos/:id', verificarToken, validarId, async (req, res) => {
    try {
        const actualizar = {}

        if (req.body.fecha) actualizar.fecha = new Date(req.body.fecha)
        if (req.body.concepto) actualizar.concepto = String(req.body.concepto).trim().slice(0, 200)
        if (req.body.cantidad !== undefined) {
            const num = Number(req.body.cantidad)
            if (!isNaN(num) && num > 0 && num <= 999999) actualizar.cantidad = num
        }
        if (req.body.categoria && categoriasPermitidas.includes(req.body.categoria)) {
            actualizar.categoria = req.body.categoria
        }

        const gastoActualizado = await Gasto.findOneAndUpdate(
            { _id: req.params.id, usuario: req.usuarioId },
            actualizar,
            { new: true }
        )
        if (!gastoActualizado) {
            return res.status(404).json({ mensaje: 'Gasto no encontrado' })
        }
        res.json(gastoActualizado)
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al actualizar gasto' })
    }
})

app.delete('/api/gastos/:id', verificarToken, validarId, async (req, res) => {
    try {
        await Gasto.findOneAndDelete({ _id: req.params.id, usuario: req.usuarioId })
        res.json({ mensaje: 'Gasto eliminado' })
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al eliminar gasto' })
    }
})

// --- RESUMEN GASTOS ---

app.get('/api/gastos/resumen/:mes', verificarToken, async (req, res) => {
    try {
        if (!/^\d{4}-\d{2}$/.test(req.params.mes)) {
            return res.status(400).json({ mensaje: 'Formato de mes inválido' })
        }

        const [anio, num] = req.params.mes.split('-').map(Number)
        const inicio = new Date(anio, num - 1, 1)
        const fin = new Date(anio, num, 0, 23, 59, 59, 999)

        const resumen = await Gasto.aggregate([
            {
                $match: {
                    fecha: { $gte: inicio, $lte: fin },
                    usuario: new mongoose.Types.ObjectId(req.usuarioId)
                }
            },
            {
                $group: {
                    _id: '$categoria',
                    total: { $sum: '$cantidad' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { total: -1 } }
        ])

        res.json(resumen)
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener resumen' })
    }
})

// --- ESTADÍSTICAS (protegida ahora) ---

app.get('/api/estadisticas', verificarToken, async (req, res) => {
    try {
        const meses = await Mes.find({ usuario: req.usuarioId }).sort({ mes: 1 })

        const camposGastos = [
            'alquiler', 'agua', 'luz', 'internet', 'suscripciones',
            'gasolina', 'compra', 'mascota', 'restaurantes', 'otros'
        ]

        const stats = meses.map(m => {
            const ingresos = (m.nomina || 0) + (m.extras || 0)
            const gastos = camposGastos.reduce((sum, c) => sum + (m[c] || 0), 0)
            return { mes: m.mes, ingresos, gastos, ahorro: ingresos - gastos }
        })

        res.json({
            meses: stats,
            totalMeses: meses.length
        })
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al calcular estadísticas' })
    }
})

// --- DASHBOARD ---

app.get('/api/dashboard', verificarToken, async (req, res) => {
    try {
        const ahora = new Date()
        const mesActual = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`

        const presupuesto = await Mes.findOne({ mes: mesActual, usuario: req.usuarioId })

        const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1)
        const finMes = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0, 23, 59, 59, 999)

        const gastosMes = await Gasto.find({
            fecha: { $gte: inicioMes, $lte: finMes },
            usuario: req.usuarioId
        }).sort({ fecha: -1 })

        const resumenCategorias = await Gasto.aggregate([
            {
                $match: {
                    fecha: { $gte: inicioMes, $lte: finMes },
                    usuario: new mongoose.Types.ObjectId(req.usuarioId)
                }
            },
            {
                $group: {
                    _id: '$categoria',
                    total: { $sum: '$cantidad' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { total: -1 } }
        ])

        const ultimoGasto = await Gasto.findOne({ usuario: req.usuarioId }).sort({ fecha: -1 })

        const hace6Meses = new Date(ahora.getFullYear(), ahora.getMonth() - 5, 1)
        const mesHace6 = `${hace6Meses.getFullYear()}-${String(hace6Meses.getMonth() + 1).padStart(2, '0')}`
        const ultimos6Meses = await Mes.find({
            mes: { $gte: mesHace6, $lte: mesActual },
            usuario: req.usuarioId
        }).sort({ mes: 1 })

        const mesAnteriorDate = new Date(ahora.getFullYear(), ahora.getMonth() - 1, 1)
        const mesAnteriorStr = `${mesAnteriorDate.getFullYear()}-${String(mesAnteriorDate.getMonth() + 1).padStart(2, '0')}`
        const presupuestoAnterior = await Mes.findOne({ mes: mesAnteriorStr, usuario: req.usuarioId })

        const inicioMesAnterior = new Date(ahora.getFullYear(), ahora.getMonth() - 1, 1)
        const finMesAnterior = new Date(ahora.getFullYear(), ahora.getMonth(), 0, 23, 59, 59, 999)
        const gastosResumenAnterior = await Gasto.aggregate([
            {
                $match: {
                    fecha: { $gte: inicioMesAnterior, $lte: finMesAnterior },
                    usuario: new mongoose.Types.ObjectId(req.usuarioId)
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$cantidad' },
                    count: { $sum: 1 }
                }
            }
        ])

        res.json({
            mesActual,
            presupuesto,
            gastosMes: gastosMes.slice(0, 5),
            totalGastosMes: gastosMes.reduce((sum, g) => sum + g.cantidad, 0),
            numGastosMes: gastosMes.length,
            resumenCategorias,
            ultimoGasto,
            ultimos6Meses,
            mesAnterior: {
                mes: mesAnteriorStr,
                presupuesto: presupuestoAnterior,
                totalGastos: gastosResumenAnterior[0]?.total || 0,
                numGastos: gastosResumenAnterior[0]?.count || 0
            }
        })
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener dashboard' })
    }
})

// --- ARRANCAR ---
// Al final del archivo, antes de app.listen
app.use((err, req, res, next) => {
    console.error(err.stack)
    res.status(500).json({ mensaje: 'Error interno del servidor' })
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
    console.log(`Servidor corriendo en puerto ${PORT}`)
})