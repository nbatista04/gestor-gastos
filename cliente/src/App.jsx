import { useState, useEffect } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js'
import { Bar, Doughnut } from 'react-chartjs-2'
import { useApp } from './contexto'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend)

const INGRESOS = [
  { campo: 'nomina', nombre: 'Nómina', emoji: '💼' },
  { campo: 'extras', nombre: 'Extras', emoji: '🎁' }
]

const GASTOS = [
  { campo: 'alquiler', nombre: 'Alquiler', emoji: '🏠', fijo: true },
  { campo: 'agua', nombre: 'Agua', emoji: '💧', fijo: true },
  { campo: 'luz', nombre: 'Luz', emoji: '💡', fijo: true },
  { campo: 'internet', nombre: 'Internet', emoji: '📡', fijo: true },
  { campo: 'suscripciones', nombre: 'Suscripciones', emoji: '📱', fijo: true },
  { campo: 'gasolina', nombre: 'Gasolina', emoji: '⛽', fijo: false },
  { campo: 'compra', nombre: 'Compra', emoji: '🛒', fijo: false },
  { campo: 'mascota', nombre: 'Mascota', emoji: '🐾', fijo: false },
  { campo: 'restaurantes', nombre: 'Restaurantes', emoji: '🍽️', fijo: false },
  { campo: 'otros', nombre: 'Otros', emoji: '📦', fijo: false }
]

const GASTOS_FIJOS = GASTOS.filter(g => g.fijo)
const GASTOS_VARIABLES = GASTOS.filter(g => !g.fijo)

const TRADUCCIONES_COLS = {
  nomina: 'Salary', extras: 'Extras', alquiler: 'Rent', agua: 'Water',
  luz: 'Electricity', internet: 'Internet', suscripciones: 'Subscriptions',
  gasolina: 'Gasoline', compra: 'Groceries', mascota: 'Pet',
  restaurantes: 'Restaurants', otros: 'Other'
}

const nombreCol = (col, idioma) => {
  if (idioma === 'en') return TRADUCCIONES_COLS[col.campo] || col.nombre
  return col.nombre
}

const COLORES_GASTOS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4',
  '#3b82f6', '#8b5cf6', '#ec4899', '#f43f5e', '#64748b'
]

const NOMBRES_MES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
]

const NOMBRES_MES_CORTO = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
]

const formatearMes = (mes, idioma = 'es') => {
  const [anio, num] = mes.split('-')
  const fecha = new Date(anio, parseInt(num) - 1)
  return fecha.toLocaleDateString(idioma === 'es' ? 'es-ES' : 'en-US', { month: 'long', year: 'numeric' })
}

const formatearMesCorto = (mes, idioma = 'es') => {
  const [anio, num] = mes.split('-')
  const fecha = new Date(anio, parseInt(num) - 1)
  return fecha.toLocaleDateString(idioma === 'es' ? 'es-ES' : 'en-US', { month: 'short' })
}

const calcularIngresos = (mes) => {
  return INGRESOS.reduce((sum, col) => sum + (mes[col.campo] || 0), 0)
}

const calcularGastos = (mes) => {
  return GASTOS.reduce((sum, col) => sum + (mes[col.campo] || 0), 0)
}

const calcularAhorro = (mes) => {
  return calcularIngresos(mes) - calcularGastos(mes)
}

const formatearDinero = (num) => {
  return num.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function Notificacion({ mensaje, tipo, onCerrar, duration }) {
  useEffect(() => {
    const timer = setTimeout(onCerrar, duration)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[100] animate-slide-in">
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg ${tipo === 'error'
        ? 'bg-red-500/10 border-red-500/30 text-red-400'
        : tipo === 'ok'
          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
          : 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400'
        }`}>
        <span>{tipo === 'error' ? '❌' : tipo === 'ok' ? '✅' : '⚠️'}</span>
        <span className="text-sm font-medium">{mensaje}</span>
        <button onClick={onCerrar} className="ml-2 opacity-50 hover:opacity-100 cursor-pointer">✕</button>
      </div>
    </div>
  )
}

function ModalConfirm({ mensaje, onConfirmar, onCancelar }) {
  const { t } = useApp()
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancelar} />
      <div className="relative fondo-tarjeta border borde rounded-2xl p-6 max-w-sm w-full animate-slide-in">
        <p className="texto text-sm mb-6">{mensaje}</p>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancelar}
            className="px-4 py-2 rounded-xl text-sm texto-sec fondo-input cursor-pointer hover:scale-105 transition-all"
          >
            {t.cancelar}
          </button>
          <button
            onClick={onConfirmar}
            className="px-4 py-2 rounded-xl text-sm font-medium bg-red-500 hover:bg-red-400 text-white cursor-pointer hover:scale-105 transition-all"
          >
            {t.confirmar}
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// COMPONENTE: CELDA EDITABLE
// ============================================================

function CeldaEditable({ valor, onGuardar, color = 'texto', esTexto = false }) {
  const [editando, setEditando] = useState(false)
  const [valorTemp, setValorTemp] = useState(valor)

  const guardar = () => {
    setEditando(false)
    const nuevoValor = esTexto ? valorTemp : parseFloat(valorTemp) || 0
    if (nuevoValor !== valor) {
      onGuardar(nuevoValor)
    }
  }

  if (editando) {
    return (
      <input
        type={esTexto ? 'text' : 'number'}
        value={valorTemp}
        onChange={(e) => setValorTemp(e.target.value)}
        onBlur={guardar}
        onKeyDown={(e) => e.key === 'Enter' && guardar()}
        autoFocus
        step="0.01"
        className="w-full fondo-input border borde p-1 rounded-lg text-xs outline-none focus:border-emerald-500/50 texto text-right transition-colors"
        style={{ minWidth: '60px' }}
      />
    )
  }

  return (
    <div
      onClick={() => { setEditando(true); setValorTemp(valor) }}
      className={`cursor-pointer text-xs text-right font-mono py-1 px-1 rounded-lg fondo-hover transition-colors ${esTexto ? 'texto-ter text-left' : color
        }`}
    >
      {esTexto
        ? (valor || '—')
        : formatearDinero(valor)
      }
    </div>
  )
}

// ============================================================
// COMPONENTE: NOTAS DE UN MES
// ============================================================

function NotasMes({ valor, onGuardar }) {
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState(valor || '')

  const guardar = () => {
    setEditando(false)
    if (texto !== valor) {
      onGuardar(texto)
    }
  }

  if (editando) {
    return (
      <input
        type="text"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={guardar}
        onKeyDown={(e) => {
          if (e.key === 'Enter') guardar()
          if (e.key === 'Escape') { setTexto(valor || ''); setEditando(false) }
        }}
        autoFocus
        placeholder="Escribe una nota..."
        className="w-full bg-white/10 border border-blue-500/50 text-white text-xs p-1.5 rounded-lg outline-none"
      />
    )
  }

  return (
    <div
      onClick={() => setEditando(true)}
      className="text-xs text-gray-600 cursor-pointer hover:text-gray-400 transition-colors truncate max-w-[120px]"
      title={valor || 'Añadir nota'}
    >
      {valor ? `📝 ${valor}` : '📝'}
    </div>
  )
}

// ============================================================
// COMPONENTE: BARRA DE PRESUPUESTO
// ============================================================

function BarraPresupuesto({ gastado, presupuesto, onCambiarPresupuesto }) {
  const { t, idioma } = useApp()
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState(presupuesto)

  const porcentaje = presupuesto > 0 ? Math.min((gastado / presupuesto) * 100, 100) : 0
  const excedido = gastado > presupuesto && presupuesto > 0

  const guardar = () => {
    setEditando(false)
    const nuevo = parseFloat(valor) || 0
    if (nuevo !== presupuesto) onCambiarPresupuesto(nuevo)
  }

  return (
    <div className="flex flex-col gap-1">
      {editando ? (
        <input
          type="number"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onBlur={guardar}
          onKeyDown={(e) => e.key === 'Enter' && guardar()}
          autoFocus
          step="0.01"
          className="w-full fondo-input border borde p-1 rounded-lg text-xs outline-none texto text-right"
          style={{ minWidth: '70px' }}
        />
      ) : (
        <div
          onClick={() => { setEditando(true); setValor(presupuesto) }}
          className="text-xs texto-ter text-right cursor-pointer fondo-hover rounded-lg px-1 py-0.5"
        >
          {presupuesto > 0 ? `${formatearDinero(presupuesto)} €` : '—'}
        </div>
      )}
      {presupuesto > 0 && (
        <div className="w-full fondo-input rounded-full h-1 overflow-hidden">
          <div
            className={`h-full rounded-full ${excedido ? 'bg-red-500' : porcentaje > 80 ? 'bg-yellow-500' : 'bg-emerald-500'}`}
            style={{ width: `${porcentaje}%` }}
          />
        </div>
      )}
    </div>
  )
}

// ============================================================
// COMPONENTE: PANEL DE ESTADÍSTICAS
// ============================================================

function PanelEstadisticas({ meses }) {
  const { t, idioma } = useApp()
  const [anioEvolucion, setAnioEvolucion] = useState(String(new Date().getFullYear()))
  const [anioFiltroEst, setAnioFiltroEst] = useState('')
  const [mesFiltroEst, setMesFiltroEst] = useState('')
  const [mesComparar1, setMesComparar1] = useState('')
  const [mesComparar2, setMesComparar2] = useState('')

  if (meses.length === 0) {
    return (
      <div className="fondo-tarjeta border borde rounded-2xl p-10 text-center">
        <p className="text-4xl mb-3">📊</p>
        <p className="texto-sec">{t.sinMeses}</p>
      </div>
    )
  }

  const todosLosMeses = meses.map(m => m.mes).sort().reverse()
  if (!mesComparar1 && todosLosMeses.length >= 1) {
    setTimeout(() => setMesComparar1(todosLosMeses[0]), 0)
  }
  if (!mesComparar2 && todosLosMeses.length >= 2) {
    setTimeout(() => setMesComparar2(todosLosMeses[1]), 0)
  }

  const datos = meses.map(m => {
    const ingresos = INGRESOS.reduce((sum, col) => sum + (m[col.campo] || 0), 0)
    const gastos = GASTOS.reduce((sum, col) => sum + (m[col.campo] || 0), 0)
    return {
      mes: m.mes,
      ingresos,
      gastos,
      ahorro: ingresos - gastos,
      tasa: ingresos > 0 ? ((ingresos - gastos) / ingresos) * 100 : 0
    }
  })

  // --- EVOLUCIÓN: filtrada por año (sin opción "todos") ---
  const aniosDisponibles = [...new Set(meses.map(m => m.mes.split('-')[0]))].sort().reverse()
  const datosEvolucion = datos.filter(d => d.mes.split('-')[0] === anioEvolucion)
  const maxValor = Math.max(...datosEvolucion.map(d => Math.max(d.ingresos, d.gastos)), 1)

  // --- DISTRIBUCIÓN: filtrada por año + mes (solo meses existentes) ---
  const mesesDisponiblesParaFiltro = [...new Set(
    meses
      .filter(m => !anioFiltroEst || m.mes.split('-')[0] === anioFiltroEst)
      .map(m => m.mes.split('-')[1])
  )].sort()

  const mesesFiltrados = meses.filter(m => {
    const [anio, mes] = m.mes.split('-')
    if (anioFiltroEst && anio !== anioFiltroEst) return false
    if (mesFiltroEst && mes !== mesFiltroEst) return false
    return true
  })

  const categoriasGastoFiltradas = GASTOS
    .map(col => ({
      nombre: nombreCol(col, idioma),
      emoji: col.emoji,
      campo: col.campo,
      valor: mesesFiltrados.reduce((sum, m) => sum + (m[col.campo] || 0), 0)
    }))
    .filter(c => c.valor > 0)
    .sort((a, b) => b.valor - a.valor)

  const totalGastosFiltrados = categoriasGastoFiltradas.reduce((sum, c) => sum + c.valor, 0)

  const textoFiltro = !anioFiltroEst && !mesFiltroEst
    ? t.total
    : mesesFiltrados.length === 1
      ? formatearMes(mesesFiltrados[0].mes, idioma)
      : `${mesesFiltrados.length} ${t.mes.toLowerCase()}${mesesFiltrados.length > 1 ? 'es' : ''}`

  // --- TOP CATEGORÍAS: respeta filtros ---
  const totalPorCategoria = {}
  mesesFiltrados.forEach(m => {
    GASTOS.forEach(col => {
      if (!totalPorCategoria[col.campo]) totalPorCategoria[col.campo] = { total: 0, config: col }
      totalPorCategoria[col.campo].total += (m[col.campo] || 0)
    })
  })
  const topCategorias = Object.values(totalPorCategoria)
    .filter(c => c.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 3)

  // --- COMPARATIVA ---
  const datosComparar1 = datos.find(d => d.mes === mesComparar1)
  const datosComparar2 = datos.find(d => d.mes === mesComparar2)

  const handleComparar1 = (valor) => {
    if (valor === mesComparar2) {
      setMesComparar2(mesComparar1)
    }
    setMesComparar1(valor)
  }

  const handleComparar2 = (valor) => {
    if (valor === mesComparar1) {
      setMesComparar1(mesComparar2)
    }
    setMesComparar2(valor)
  }

  const coloresGrafica = [
    'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-emerald-500',
    'bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-cyan-500',
    'bg-lime-500', 'bg-amber-500', 'bg-indigo-500', 'bg-rose-500'
  ]

  // Estadísticas generales
  const hayEstadisticas = meses.length >= 2

  const mediaIngresos = hayEstadisticas ? datos.reduce((s, d) => s + d.ingresos, 0) / datos.length : 0
  const mediaGastos = hayEstadisticas ? datos.reduce((s, d) => s + d.gastos, 0) / datos.length : 0
  const mediaAhorro = hayEstadisticas ? datos.reduce((s, d) => s + d.ahorro, 0) / datos.length : 0
  const mediaTasa = hayEstadisticas ? datos.reduce((s, d) => s + d.tasa, 0) / datos.length : 0

  const mejorMes = datos.reduce((mejor, d) => d.ahorro > mejor.ahorro ? d : mejor)
  const peorMes = datos.reduce((peor, d) => d.ahorro < peor.ahorro ? d : peor)

  const mitad = Math.floor(datos.length / 2)
  const primeraMitad = datos.slice(0, mitad)
  const segundaMitad = datos.slice(mitad)
  const mediaPrimera = primeraMitad.length > 0 ? primeraMitad.reduce((s, d) => s + d.gastos, 0) / primeraMitad.length : 0
  const mediaSegunda = segundaMitad.length > 0 ? segundaMitad.reduce((s, d) => s + d.gastos, 0) / segundaMitad.length : 0
  const tendencia = mediaSegunda - mediaPrimera

  let racha = 0
  for (let i = datos.length - 1; i >= 0; i--) {
    if (datos[i].ahorro > 0) racha++
    else break
  }

  // Reset mesFiltroEst si no existe en los disponibles
  if (mesFiltroEst && !mesesDisponiblesParaFiltro.includes(mesFiltroEst)) {
    setTimeout(() => setMesFiltroEst(''), 0)
  }

  const selectorFiltros = (
    <div className="flex gap-2">
      <select
        value={anioFiltroEst}
        onChange={(e) => setAnioFiltroEst(e.target.value)}
        className="fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none texto cursor-pointer transition-colors"
      >
        <option value="">{t.todosAnios}</option>
        {aniosDisponibles.map(anio => (
          <option key={anio} value={anio}>{anio}</option>
        ))}
      </select>
      <select
        value={mesFiltroEst}
        onChange={(e) => setMesFiltroEst(e.target.value)}
        className="fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none texto cursor-pointer transition-colors"
      >
        <option value="">{t.todosMeses}</option>
        {mesesDisponiblesParaFiltro.map(num => {
          const fecha = new Date(2024, parseInt(num) - 1)
          const nombre = fecha.toLocaleDateString(idioma === 'es' ? 'es-ES' : 'en-US', { month: 'long' })
          return <option key={num} value={num}>{nombre.charAt(0).toUpperCase() + nombre.slice(1)}</option>
        })}
      </select>
    </div>
  )

  return (
    <div className="flex flex-col gap-6 pagina-transicion">
      <h2 className="text-xl font-bold texto">{t.panelEstadisticas}</h2>

      {/* EVOLUCIÓN MENSUAL */}
      <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
          <h3 className="text-sm font-semibold texto-sec">{t.evolucionMensual}</h3>
          <select
            value={anioEvolucion}
            onChange={(e) => setAnioEvolucion(e.target.value)}
            className="fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none texto cursor-pointer transition-colors"
          >
            {aniosDisponibles.map(anio => (
              <option key={anio} value={anio}>{anio}</option>
            ))}
          </select>
        </div>
        {datosEvolucion.length > 0 ? (
          <>
            <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
              <div className="flex items-end gap-2 sm:gap-4 h-[220px] sm:h-[270px] min-w-[600px] sm:min-w-0">
                {datosEvolucion.map((d, i) => {
                  const alturaIngresos = (d.ingresos / maxValor) * 100
                  const alturaGastos = (d.gastos / maxValor) * 100
                  const ahorro = d.ingresos - d.gastos
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      <div className="flex gap-0.5 sm:gap-1 items-end flex-1 w-full">
                        <div className="flex-1 flex flex-col justify-end items-center h-full">
                          <p className="text-[8px] sm:text-[9px] font-mono text-emerald-400/70 mb-0.5">
                            {formatearDinero(d.ingresos)}€
                          </p>
                          <div
                            className="w-full bg-emerald-500/50 rounded-t-md transition-all hover:bg-emerald-500/70"
                            style={{ height: `${alturaIngresos}%` }}
                            title={`${t.ingresos}: ${formatearDinero(d.ingresos)}€`}
                          />
                        </div>
                        <div className="flex-1 flex flex-col justify-end items-center h-full">
                          <p className="text-[8px] sm:text-[9px] font-mono text-red-400/70 mb-0.5">
                            {formatearDinero(d.gastos)}€
                          </p>
                          <div
                            className="w-full bg-red-500/50 rounded-t-md transition-all hover:bg-red-500/70"
                            style={{ height: `${alturaGastos}%` }}
                            title={`${t.gastos}: ${formatearDinero(d.gastos)}€`}
                          />
                        </div>
                      </div>
                      <p className={`text-[9px] sm:text-[10px] font-mono ${ahorro >= 0 ? 'text-emerald-500/70' : 'text-red-500/70'}`}>
                        {ahorro >= 0 ? '+' : ''}{formatearDinero(ahorro)}€
                      </p>
                      <p className="text-[9px] sm:text-[10px] texto-ter">{formatearMesCorto(d.mes, idioma)}</p>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="flex gap-6 mt-4 justify-center">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm bg-emerald-500/50" />
                <span className="text-xs texto-ter">{t.ingresos}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm bg-red-500/50" />
                <span className="text-xs texto-ter">{t.gastoss}</span>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-6">
            <p className="text-3xl mb-2">📊</p>
            <p className="texto-sec text-sm">{t.sinMeses}</p>
          </div>
        )}
      </div>
      {/* DISTRIBUCIÓN DE GASTOS */}
      <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
          <div>
            <h3 className="text-sm font-semibold texto-sec">{t.distribucionGastos}</h3>
            <p className="text-xs texto-ter mt-1">{textoFiltro}</p>
          </div>
          {selectorFiltros}
        </div>
        {totalGastosFiltrados > 0 ? (
          <>
            <div className="w-full h-8 rounded-xl overflow-hidden flex mb-6">
              {categoriasGastoFiltradas.map((cat, i) => (
                <div
                  key={cat.nombre}
                  className={`${coloresGrafica[i % coloresGrafica.length]} transition-all hover:opacity-80`}
                  style={{ width: `${(cat.valor / totalGastosFiltrados) * 100}%` }}
                  title={`${cat.emoji} ${cat.nombre}: ${formatearDinero(cat.valor)}€`}
                />
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {categoriasGastoFiltradas.map((cat, i) => {
                const porcentaje = ((cat.valor / totalGastosFiltrados) * 100).toFixed(1)
                return (
                  <div key={cat.nombre} className="flex items-center justify-between p-2 rounded-xl fondo-hover">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-sm ${coloresGrafica[i % coloresGrafica.length]}`} />
                      <span className="text-sm texto-sec">{cat.emoji} {cat.nombre}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono font-bold texto">{formatearDinero(cat.valor)} €</span>
                      <span className="text-xs texto-ter">{porcentaje}%</span>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="flex justify-between items-center mt-4 pt-4 border-t borde">
              <span className="text-sm font-semibold texto-sec">{t.total}</span>
              <span className="text-lg font-mono font-bold text-red-400">{formatearDinero(totalGastosFiltrados)} €</span>
            </div>
          </>
        ) : (
          <div className="text-center py-6">
            <p className="text-3xl mb-2">📊</p>
            <p className="texto-sec text-sm">{t.sinGastosRegistrados}</p>
          </div>
        )}
      </div>

      {/* MEDIAS - Solo si hay 2+ meses */}
      {hayEstadisticas && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-5">
              <p className="text-xs texto-ter mb-1">{t.mediasMensuales}</p>
              <div className="flex flex-col gap-2 mt-3">
                <div className="flex justify-between">
                  <span className="text-xs texto-ter">{t.ingresosMedia}</span>
                  <span className="text-xs font-mono text-emerald-400">{formatearDinero(mediaIngresos)} €</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs texto-ter">{t.gastosMedia}</span>
                  <span className="text-xs font-mono text-red-400">{formatearDinero(mediaGastos)} €</span>
                </div>
                <div className="flex justify-between border-t borde pt-2">
                  <span className="text-xs texto-ter">{t.ahorroMedia}</span>
                  <span className={`text-xs font-mono font-bold ${mediaAhorro >= 0 ? 'text-blue-400' : 'text-orange-400'}`}>
                    {formatearDinero(mediaAhorro)} €
                  </span>
                </div>
              </div>
            </div>

            <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-5">
              <p className="text-xs texto-ter mb-1">{t.tasaDeAhorro}</p>
              <p className={`text-3xl font-bold font-mono mt-2 ${mediaTasa >= 20 ? 'text-emerald-400' : mediaTasa >= 0 ? 'text-yellow-400' : 'text-red-400'}`}>
                {mediaTasa.toFixed(1)}%
              </p>
              <div className="w-full fondo-input rounded-full h-2 mt-3 overflow-hidden">
                <div
                  className={`h-full rounded-full ${mediaTasa >= 20 ? 'bg-emerald-500' : mediaTasa >= 0 ? 'bg-yellow-500' : 'bg-red-500'}`}
                  style={{ width: `${Math.min(Math.max(mediaTasa, 0), 100)}%` }}
                />
              </div>
            </div>

            <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-5">
              <p className="text-xs texto-ter mb-1">{t.mejorMes}</p>
              <p className="text-sm font-medium texto mt-2">{formatearMes(mejorMes.mes, idioma)}</p>
              <p className="text-lg font-bold font-mono text-emerald-400">{formatearDinero(mejorMes.ahorro)} €</p>
              <div className="border-t borde mt-3 pt-3">
                <p className="text-xs texto-ter mb-1">{t.peorMes}</p>
                <p className="text-sm font-medium texto">{formatearMes(peorMes.mes, idioma)}</p>
                <p className={`text-lg font-bold font-mono ${peorMes.ahorro >= 0 ? 'text-blue-400' : 'text-red-400'}`}>
                  {formatearDinero(peorMes.ahorro)} €
                </p>
              </div>
            </div>

            <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-5">
              <p className="text-xs texto-ter mb-1">{t.tendencia}</p>
              <p className={`text-2xl font-bold mt-2 ${tendencia <= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {tendencia <= 0 ? '📉' : '📈'} {tendencia <= 0 ? '' : '+'}{formatearDinero(tendencia)} €
              </p>
              <div className="border-t borde mt-3 pt-3">
                <p className="text-xs texto-ter mb-1">{t.rachaAhorro}</p>
                <p className="text-2xl font-bold text-emerald-400">🔥 {racha}</p>
                <p className="text-xs texto-ter">{t.mesesSeguidos}</p>
              </div>
            </div>
          </div>

          {/* COMPARATIVA */}
          <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4">
              <h3 className="text-sm font-semibold texto-sec">{t.comparativa}</h3>
              <div className="flex gap-2 items-center">
                <select
                  value={mesComparar2}
                  onChange={(e) => handleComparar2(e.target.value)}
                  className="fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none texto cursor-pointer transition-colors"
                >
                  {todosLosMeses.map(m => (
                    <option key={m} value={m}>{formatearMes(m, idioma)}</option>
                  ))}
                </select>
                <span className="text-xs texto-ter">vs</span>
                <select
                  value={mesComparar1}
                  onChange={(e) => handleComparar1(e.target.value)}
                  className="fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none texto cursor-pointer transition-colors"
                >
                  {todosLosMeses.map(m => (
                    <option key={m} value={m}>{formatearMes(m, idioma)}</option>
                  ))}
                </select>
              </div>
            </div>
            {datosComparar1 && datosComparar2 && mesComparar1 !== mesComparar2 ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: t.ingresoss, key: 'ingresos', colorA: 'bg-emerald-500/40', colorB: 'bg-emerald-500/70', textColor: 'text-emerald-400' },
                  { label: t.gastos, key: 'gastos', colorA: 'bg-red-500/40', colorB: 'bg-red-500/70', textColor: 'text-red-400' },
                  { label: t.ahorro, key: 'ahorro', colorA: 'bg-blue-500/40', colorB: 'bg-blue-500/70', textColor: 'text-blue-400' }
                ].map(({ label, key, colorA, colorB, textColor }) => {
                  const val1 = datosComparar1[key]
                  const val2 = datosComparar2[key]
                  const maxBar = Math.max(Math.abs(val1), Math.abs(val2), 1)
                  const esAhorro = key === 'ahorro'
                  return (
                    <div key={key}>
                      <p className="text-xs texto-ter mb-2">{label}</p>
                      <div className="flex items-end gap-3">
                        <div className="flex-1">
                          <p className="text-[10px] texto-ter mb-1">{formatearMesCorto(mesComparar2, idioma)}</p>
                          <div className="w-full fondo-input rounded-lg h-6 overflow-hidden">
                            <div
                              className={`h-full rounded-lg ${esAhorro && val2 < 0 ? 'bg-orange-500/40' : colorA}`}
                              style={{ width: `${(Math.abs(val2) / maxBar) * 100}%` }}
                            />
                          </div>
                          <p className={`text-xs font-mono mt-1 ${esAhorro && val2 < 0 ? 'text-orange-400' : textColor}`}>
                            {formatearDinero(val2)}€
                          </p>
                        </div>
                        <div className="flex-1">
                          <p className="text-[10px] texto-ter mb-1">{formatearMesCorto(mesComparar1, idioma)}</p>
                          <div className="w-full fondo-input rounded-lg h-6 overflow-hidden">
                            <div
                              className={`h-full rounded-lg ${esAhorro && val1 < 0 ? 'bg-orange-500/70' : colorB}`}
                              style={{ width: `${(Math.abs(val1) / maxBar) * 100}%` }}
                            />
                          </div>
                          <p className={`text-xs font-mono mt-1 ${esAhorro && val1 < 0 ? 'text-orange-400' : textColor}`}>
                            {formatearDinero(val1)}€
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="text-center py-6">
                <p className="text-3xl mb-2">🔄</p>
                <p className="texto-sec text-sm">{t.sinMeses}</p>
              </div>
            )}
          </div>

          {/* TOP CATEGORÍAS */}
          <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4">
              <h3 className="text-sm font-semibold texto-sec">{t.topCategorias}</h3>
              <p className="text-xs texto-ter">{textoFiltro}</p>
            </div>
            {topCategorias.length > 0 ? (
              <div className="flex flex-col gap-3">
                {topCategorias.map((cat, i) => {
                  const media = cat.total / mesesFiltrados.length
                  const porcentajeMax = topCategorias[0].total > 0 ? (cat.total / topCategorias[0].total) * 100 : 0
                  const medallas = ['🥇', '🥈', '🥉']
                  return (
                    <div key={cat.config.campo} className="flex items-center gap-3">
                      <span className="text-xl">{medallas[i]}</span>
                      <div className="flex-1">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm texto-sec">{cat.config.emoji} {nombreCol(cat.config, idioma)}</span>
                          <div className="text-right">
                            <span className="text-sm font-mono font-bold text-red-400">{formatearDinero(cat.total)} €</span>
                            <span className="text-[10px] texto-ter ml-2">(~{formatearDinero(media)}€/{t.mes.toLowerCase()})</span>
                          </div>
                        </div>
                        <div className="w-full fondo-input rounded-full h-2 overflow-hidden">
                          <div className="h-full rounded-full bg-red-500/50" style={{ width: `${porcentajeMax}%` }} />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="texto-sec text-sm">{t.sinGastosRegistrados}</p>
              </div>
            )}
          </div>

          {/* EVOLUCIÓN AHORRO */}
          <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
            <h3 className="text-sm font-semibold texto-sec mb-4">{t.ahorro}</h3>
            <div className="flex items-end gap-2 sm:gap-3 h-[150px]">
              {datos.map((d, i) => {
                const maxAhorro = Math.max(...datos.map(x => Math.abs(x.ahorro)), 1)
                const altura = (Math.abs(d.ahorro) / maxAhorro) * 100
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <div className="flex-1 w-full flex flex-col justify-end">
                      <div
                        className={`w-full rounded-t-md transition-all hover:opacity-80 ${d.ahorro >= 0 ? 'bg-blue-500/50' : 'bg-orange-500/50'}`}
                        style={{ height: `${altura}%` }}
                        title={`${formatearMes(d.mes, idioma)}: ${formatearDinero(d.ahorro)}€`}
                      />
                    </div>
                    <p className={`text-[9px] sm:text-[10px] font-mono ${d.ahorro >= 0 ? 'text-blue-400' : 'text-orange-400'}`}>
                      {formatearDinero(d.ahorro)}
                    </p>
                    <p className="text-[9px] sm:text-[10px] texto-ter">{formatearMesCorto(d.mes, idioma)}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

// ============================================================
// COMPONENTE: FORMULARIO DE GASTO
// ============================================================

function FormularioGasto({ onGuardar, onCancelar, gastoInicial, mesSeleccionado }) {
  const { t, idioma } = useApp()
  const [fecha, setFecha] = useState(
    gastoInicial
      ? new Date(gastoInicial.fecha).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0]
  )
  const [concepto, setConcepto] = useState(gastoInicial?.concepto || '')
  const [cantidad, setCantidad] = useState(gastoInicial?.cantidad || '')
  const [categoria, setCategoria] = useState(gastoInicial?.categoria || 'compra')

  const enviar = (e) => {
    e.preventDefault()
    if (!concepto || !cantidad) return
    onGuardar({
      fecha,
      concepto,
      cantidad: parseFloat(cantidad),
      categoria
    })
  }

  return (
    <form onSubmit={enviar} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label className="text-xs texto-ter mb-1 block">{t.fecha}</label>
        <input
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          className="w-full fondo-input border borde p-3 rounded-xl text-sm outline-none focus:border-emerald-500/50 texto transition-colors"
        />
      </div>

      <div>
        <label className="text-xs texto-ter mb-1 block">{t.concepto}</label>
        <input
          type="text"
          value={concepto}
          onChange={(e) => setConcepto(e.target.value)}
          placeholder={t.conceptoPlaceholder}
          className="w-full fondo-input border borde p-3 rounded-xl text-sm outline-none focus:border-emerald-500/50 texto texto-ph transition-colors"
          required
        />
      </div>

      <div>
        <label className="text-xs texto-ter mb-1 block">{t.cantidad}</label>
        <input
          type="number"
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
          placeholder="0.00"
          step="0.01"
          min="0"
          className="w-full fondo-input border borde p-3 rounded-xl text-sm outline-none focus:border-emerald-500/50 texto texto-ph transition-colors"
          required
        />
      </div>

      <div>
        <label className="text-xs texto-ter mb-1 block">{t.categoria}</label>
        <select
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          className="w-full fondo-input border borde p-3 rounded-xl text-sm outline-none focus:border-emerald-500/50 texto cursor-pointer transition-colors"
        >
          {GASTOS.map(g => (
            <option key={g.campo} value={g.campo}>
              {g.emoji} {nombreCol(g, idioma)}
            </option>
          ))}
        </select>
      </div>

      <div className="sm:col-span-2 flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancelar}
          className="px-4 py-2 rounded-xl text-sm texto-ter fondo-input cursor-pointer transition-all hover:scale-105"
        >
          {t.cancelar}
        </button>
        <button
          type="submit"
          className="bg-emerald-500 hover:bg-emerald-400 text-black px-6 py-2 rounded-xl text-sm font-medium cursor-pointer transition-all"
        >
          {gastoInicial ? t.guardarCambios : t.anadirGasto}
        </button>
      </div>
    </form>
  )
}

// ============================================================
// COMPONENTE: PANEL DE GASTOS
// ============================================================

function PanelGastos({ meses, token, setConfirmacion, setNotificacion }) {
  const { t, idioma } = useApp()
  const mesActual = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
  const [mesSeleccionado, setMesSeleccionado] = useState(mesActual)
  const [gastos, setGastos] = useState([])
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [gastoEditando, setGastoEditando] = useState(null)
  const [categoriaFiltro, setCategoriaFiltro] = useState('')
  const [resumenCategorias, setResumenCategorias] = useState([])

  useEffect(() => {
    obtenerGastos()
    obtenerResumen()
  }, [mesSeleccionado, categoriaFiltro])

  const obtenerGastos = async () => {
    try {
      let url = `/api/gastos?mes=${mesSeleccionado}`
      if (categoriaFiltro) url += `&categoria=${categoriaFiltro}`
      const respuesta = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const datos = await respuesta.json()
      setGastos(datos)
    } catch (error) {
      console.log('Error:', error)
    }
  }

  const obtenerResumen = async () => {
    try {
      const respuesta = await fetch(`/api/gastos/resumen/${mesSeleccionado}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const datos = await respuesta.json()
      setResumenCategorias(datos)
    } catch (error) {
      console.log('Error:', error)
    }
  }

  const crearGasto = async (datos) => {
    try {
      const respuesta = await fetch('/api/gastos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(datos)
      })
      if (respuesta.ok) {
        setMostrarFormulario(false)
        obtenerGastos()
        obtenerResumen()
      }
    } catch (error) {
      console.log('Error:', error)
    }
  }

  const editarGasto = async (datos) => {
    try {
      const respuesta = await fetch(`/api/gastos/${gastoEditando._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(datos)
      })
      if (respuesta.ok) {
        setGastoEditando(null)
        obtenerGastos()
        obtenerResumen()
      }
    } catch (error) {
      console.log('Error:', error)
    }
  }

  const eliminarGasto = async (id) => {
    setConfirmacion({
      mensaje: t.confirmarEliminarGasto,
      accion: async () => {
        try {
          await fetch(`/api/gastos/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
          })
          obtenerGastos()
          obtenerResumen()
          setNotificacion({ mensaje: t.gastoEliminado, tipo: 'ok', duration: 3000 })

        } catch (error) {
          console.log('Error:', error)
        }
      }
    })
  }


  const totalGastos = gastos.reduce((sum, g) => sum + g.cantidad, 0)
  const mesPresupuesto = meses.find(m => m.mes === mesSeleccionado)

  return (
    <div className="flex flex-col gap-6 pagina-transicion">

      {/* CABECERA */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <h2 className="text-xl font-bold texto">{t.gastosDetallados}</h2>
        <div className="flex flex-wrap gap-2">
          <select
            value={mesSeleccionado.split('-')[0]}
            onChange={(e) => setMesSeleccionado(`${e.target.value}-${mesSeleccionado.split('-')[1]}`)}
            className="fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none texto cursor-pointer transition-colors"
          >
            {[...Array(5)].map((_, i) => {
              const anio = new Date().getFullYear() - 2 + i
              return <option key={anio} value={anio}>{anio}</option>
            })}
          </select>
          <select
            value={mesSeleccionado.split('-')[1]}
            onChange={(e) => setMesSeleccionado(`${mesSeleccionado.split('-')[0]}-${e.target.value}`)}
            className="fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none texto cursor-pointer transition-colors"
          >
            {[...Array(12)].map((_, i) => {
              const num = String(i + 1).padStart(2, '0')
              const fecha = new Date(2024, i)
              const nombre = fecha.toLocaleDateString(idioma === 'es' ? 'es-ES' : 'en-US', { month: 'long' })
              return <option key={num} value={num}>{nombre.charAt(0).toUpperCase() + nombre.slice(1)}</option>
            })}
          </select>
          <button
            onClick={() => { setMostrarFormulario(!mostrarFormulario); setGastoEditando(null) }}
            className="bg-emerald-500 hover:bg-emerald-400 text-black px-4 py-2 rounded-xl text-sm font-medium cursor-pointer transition-all"
          >
            {mostrarFormulario ? t.cerrar : t.nuevoGasto}
          </button>
        </div>
      </div>

      {/* FORMULARIO */}
      {(mostrarFormulario || gastoEditando) && (
        <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
          <h3 className="text-sm font-semibold texto-sec mb-4">
            {gastoEditando ? t.editarGasto : t.nuevoGastoForm}
          </h3>
          <FormularioGasto
            onGuardar={gastoEditando ? editarGasto : crearGasto}
            onCancelar={() => { setMostrarFormulario(false); setGastoEditando(null) }}
            gastoInicial={gastoEditando}
            mesSeleccionado={mesSeleccionado}
          />
        </div>
      )}

      {/* RESUMEN POR CATEGORÍA */}
      {resumenCategorias.length > 0 && (
        <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
          <h3 className="text-sm font-semibold texto-sec mb-4">{t.presupuestoVsGastado}</h3>

          {!mesPresupuesto && (
            <p className="text-xs text-yellow-400/70 mb-3">{t.mesNoTienePresupuesto}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {resumenCategorias.map(cat => {
              const config = GASTOS.find(g => g.campo === cat._id)
              if (!config) return null

              const presupuestado = mesPresupuesto ? (mesPresupuesto[cat._id] || 0) : 0
              const porcentaje = presupuestado > 0 ? Math.min((cat.total / presupuestado) * 100, 100) : 0
              const excedido = cat.total > presupuestado && presupuestado > 0

              return (
                <button
                  key={cat._id}
                  onClick={() => setCategoriaFiltro(categoriaFiltro === cat._id ? '' : cat._id)}
                  className={`flex flex-col gap-2 p-3 rounded-xl border transition-all cursor-pointer text-left ${categoriaFiltro === cat._id
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : 'borde fondo-hover'
                    }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-sm">
                      {config.emoji} {nombreCol(config, idioma)}
                    </span>
                    <span className="text-sm font-mono font-bold text-red-400">
                      {formatearDinero(cat.total)} €
                    </span>
                  </div>

                  {presupuestado > 0 && (
                    <>
                      <div className="w-full fondo-input rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${excedido ? 'bg-red-500' : porcentaje > 80 ? 'bg-yellow-500' : 'bg-emerald-500'
                            }`}
                          style={{ width: `${porcentaje}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] texto-ter">
                        <span>{t.presupuestado}: {formatearDinero(presupuestado)}€</span>
                        <span>
                          {excedido
                            ? `${t.excedidoEn} ${formatearDinero(cat.total - presupuestado)}€`
                            : `${t.restante}: ${formatearDinero(presupuestado - cat.total)}€`
                          }
                        </span>
                      </div>
                    </>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* FILTRO ACTIVO */}
      {categoriaFiltro && (
        <div className="flex items-center gap-2">
          <span className="text-xs texto-ter">{t.filtrandoPor}</span>
          <span className="text-xs fondo-input texto px-2 py-1 rounded-lg">
            {GASTOS.find(g => g.campo === categoriaFiltro)?.emoji}{' '}
            {GASTOS.find(g => g.campo === categoriaFiltro)?.nombre}
          </span>
          <button
            onClick={() => setCategoriaFiltro('')}
            className="text-xs text-red-400 hover:text-red-300 cursor-pointer transition-colors"
          >
            {t.quitarFiltro}
          </button>
        </div>
      )}

      {/* LISTA DE GASTOS */}
      <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
        {gastos.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-3xl mb-2">🧾</p>
            <p className="texto-ter text-sm">{t.sinGastosEnMes} {formatearMes(mesSeleccionado, idioma)}</p>
            <p className="texto-ter text-xs mt-1">{t.pulsaNuevoGasto}</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              {gastos.map(gasto => {
                const cat = GASTOS.find(g => g.campo === gasto.categoria)
                return (
                  <div
                    key={gasto._id}
                    className="flex justify-between items-center p-3 rounded-xl fondo-hover transition-colors group"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-8 h-8 rounded-lg fondo-input flex items-center justify-center text-sm shrink-0">
                        {cat?.emoji || '📦'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium texto truncate">{gasto.concepto}</p>
                        <p className="text-[10px] texto-ter">
                          {new Date(gasto.fecha).toLocaleDateString(idioma === 'es' ? 'es-ES' : 'en-US', {
                            day: 'numeric',
                            month: 'short'
                          })}
                          {' · '}{cat ? nombreCol(cat, idioma) : '' || gasto.categoria}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <p className="text-sm font-mono font-bold text-red-400">
                        -{formatearDinero(gasto.cantidad)} €
                      </p>
                      <div className="hidden sm:flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => { setGastoEditando(gasto); setMostrarFormulario(false) }}
                          className="w-7 h-7 rounded-lg fondo-input flex items-center justify-center cursor-pointer hover:bg-blue-500/20 text-xs transition-colors"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => eliminarGasto(gasto._id)}
                          className="w-7 h-7 rounded-lg fondo-input flex items-center justify-center cursor-pointer hover:bg-red-500/20 text-xs transition-colors"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* TOTAL */}
            <div className="flex justify-between items-center mt-4 pt-4 border-t borde">
              <span className="text-sm font-semibold texto-sec">{t.total}</span>
              <span className="text-lg font-mono font-bold text-red-400">
                {formatearDinero(totalGastos)} €
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ============================================================
// COMPONENTE: ALERTAS DEL DASHBOARD
// ============================================================

function AlertasDashboard({ datos, tasaAhorro }) {
  const { t, idioma } = useApp()
  const { presupuesto, totalGastosMes, numGastosMes, resumenCategorias, ultimoGasto, mesActual, mesAnterior } = datos

  const alertas = []

  // Alertas de categorías
  if (presupuesto) {
    GASTOS.forEach(col => {
      const presupuestado = presupuesto[col.campo] || 0
      if (presupuestado <= 0) return

      const resumen = resumenCategorias.find(r => r._id === col.campo)
      const gastado = resumen ? resumen.total : 0
      const porcentaje = (gastado / presupuestado) * 100

      if (col.fijo) {
        if (gastado > presupuestado) {
          alertas.push({
            tipo: 'warning',
            emoji: '📌',
            texto: `${col.emoji} ${nombreCol(col, idioma)}: ${formatearDinero(gastado - presupuestado)}€ ${t.masDeLorevisto}`,
            subtexto: `${t.previsto}: ${formatearDinero(presupuestado)}€ · ${t.real}: ${formatearDinero(gastado)}€`
          })
        }
        return
      }

      if (gastado > presupuestado) {
        alertas.push({
          tipo: 'error',
          emoji: '🚨',
          texto: `${col.emoji} ${nombreCol(col, idioma)}: ${t.excedido} ${formatearDinero(gastado - presupuestado)}€`,
          subtexto: `${t.presupuestado}: ${formatearDinero(presupuestado)}€ · ${t.gastado}: ${formatearDinero(gastado)}€`
        })
      } else if (porcentaje >= 80) {
        alertas.push({
          tipo: 'warning',
          emoji: '⚠️',
          texto: `${col.emoji} ${nombreCol(col, idioma)}: ${t.alDelPresupuesto.replace('{0}', porcentaje.toFixed(0))}`,
          subtexto: `${t.quedan} ${formatearDinero(presupuestado - gastado)}€ ${t.disponibles}`
        })
      }
    })
  }

  // Días sin registrar
  if (ultimoGasto && numGastosMes > 0) {
    const diasSinRegistro = Math.floor((new Date() - new Date(ultimoGasto.fecha)) / (1000 * 60 * 60 * 24))
    if (diasSinRegistro >= 3) {
      alertas.push({
        tipo: 'info',
        emoji: '📝',
        texto: t.diasSinRegistrar.replace('{0}', diasSinRegistro),
        subtexto: t.recuerdaApuntar
      })
    }
  }

  // Sin gastos
  if (numGastosMes === 0) {
    alertas.push({
      tipo: 'info',
      emoji: '🧾',
      texto: t.sinGastosRegistrados,
      subtexto: t.veAGastos
    })
  }

  // Sin presupuesto
  if (!presupuesto) {
    alertas.push({
      tipo: 'warning',
      emoji: '📋',
      texto: t.sinPresupuestoMes,
      subtexto: t.veAPresupuesto
    })
  }

  // Comparativa mes anterior
  if (mesAnterior.totalGastos > 0 && totalGastosMes > 0) {
    const diferencia = totalGastosMes - mesAnterior.totalGastos
    if (diferencia > 0) {
      alertas.push({
        tipo: 'warning',
        emoji: '📈',
        texto: t.hasGastadoMas.replace('{0}', formatearDinero(diferencia)).replace('{1}', formatearMes(mesAnterior.mes, idioma)),
        subtexto: `${t.gastos} ${formatearMes(mesAnterior.mes, idioma)}: ${formatearDinero(mesAnterior.totalGastos)}€ · ${t.gastos} ${formatearMes(mesActual, idioma)}: ${formatearDinero(totalGastosMes)}€`
      })
    } else {
      alertas.push({
        tipo: 'success',
        emoji: '📉',
        texto: t.hasGastadoMenos.replace('{0}', formatearDinero(Math.abs(diferencia))).replace('{1}', formatearMes(mesAnterior.mes, idioma)),
        subtexto: t.buenRitmo
      })
    }
  }

  // Tasa de ahorro alta
  if (tasaAhorro >= 30) {
    alertas.push({
      tipo: 'success',
      emoji: '🏆',
      texto: t.tasaAhorroAlta.replace('{0}', tasaAhorro.toFixed(0)),
      subtexto: t.excelente
    })
  }

  if (alertas.length === 0) return null

  const colores = {
    error: 'bg-red-500/10 border-red-500/20',
    warning: 'bg-yellow-500/10 border-yellow-500/20',
    info: 'bg-blue-500/10 border-blue-500/20',
    success: 'bg-emerald-500/10 border-emerald-500/20'
  }

  return (
    <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
      <h3 className="text-sm font-semibold texto-sec mb-4">{t.alertas}</h3>
      <div className="flex flex-col gap-2">
        {alertas.map((alerta, i) => (
          <div key={i} className={`${colores[alerta.tipo]} border rounded-xl p-3`}>
            <p className="text-sm">
              <span className="mr-1.5">{alerta.emoji}</span>
              {alerta.texto}
            </p>
            {alerta.subtexto && (
              <p className="text-xs texto-ter mt-0.5 ml-7">{alerta.subtexto}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
// ============================================================
// COMPONENTE: DASHBOARD
// ============================================================
function Dashboard({ meses, onCambiarVista, token }) {
  const { t, tema, idioma } = useApp()
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    obtenerDatos()
  }, [])

  const obtenerDatos = async () => {
    try {
      setCargando(true)
      const respuesta = await fetch('/api/dashboard', {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await respuesta.json()
      setDatos(data)
    } catch (error) {
      console.log('Error:', error)
    } finally {
      setCargando(false)
    }
  }

  if (cargando) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <p className="text-4xl mb-3 animate-bounce">💰</p>
          <p className="texto-ter animate-pulse">{t.cargandoDashboard}</p>
        </div>
      </div>
    )
  }

  if (!datos) {
    return (
      <div className="text-center py-20">
        <p className="text-4xl mb-3">😵</p>
        <p className="texto-ter">{t.errorCargar}</p>
      </div>
    )
  }

  const { presupuesto, gastosMes, totalGastosMes, numGastosMes, resumenCategorias, ultimos6Meses, mesActual, mesAnterior } = datos

  const ingresosPresupuestados = presupuesto
    ? (presupuesto.nomina || 0) + (presupuesto.extras || 0)
    : 0

  const gastosPresupuestados = presupuesto
    ? GASTOS.reduce((sum, col) => sum + (presupuesto[col.campo] || 0), 0)
    : 0

  const ahora = new Date()
  const diaActual = ahora.getDate()
  const diasDelMes = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0).getDate()
  const porcentajeMesTranscurrido = (diaActual / diasDelMes) * 100

  const porcentajePresupuesto = gastosPresupuestados > 0
    ? Math.min((totalGastosMes / gastosPresupuestados) * 100, 100)
    : 0
  const excedidoPresupuesto = totalGastosMes > gastosPresupuestados && gastosPresupuestados > 0

  const gastosFijosPresupuestados = presupuesto
    ? GASTOS_FIJOS.reduce((sum, col) => sum + (presupuesto[col.campo] || 0), 0)
    : 0

  const totalFijosGastados = resumenCategorias
    .filter(cat => GASTOS_FIJOS.find(g => g.campo === cat._id))
    .reduce((sum, cat) => sum + cat.total, 0)

  const totalVariablesGastados = totalGastosMes - totalFijosGastados

  const ahorroEstimado = diaActual > 0
    ? ingresosPresupuestados - gastosFijosPresupuestados - ((totalVariablesGastados / diaActual) * diasDelMes)
    : ingresosPresupuestados - gastosFijosPresupuestados

  const totalVariablesPresupuestado = presupuesto
    ? GASTOS_VARIABLES.reduce((sum, col) => sum + (presupuesto[col.campo] || 0), 0)
    : 0

  const datosGrafica = ultimos6Meses.map(m => ({
    mes: formatearMesCorto(m.mes, idioma),
    ingresos: INGRESOS.reduce((sum, col) => sum + (m[col.campo] || 0), 0),
    gastos: GASTOS.reduce((sum, col) => sum + (m[col.campo] || 0), 0)
  }))

  const maxGrafica = Math.max(
    ...datosGrafica.map(d => Math.max(d.ingresos, d.gastos)),
    1
  )

  return (
    <div className="flex flex-col gap-4 sm:gap-6 pagina-transicion">

      {/* SALUDO */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold mb-1">
            {(ahora.getHours() < 13 && ahora.getHours() > 5) ? t.buenosDias : (ahora.getHours() < 21 && ahora.getHours() > 13) ? t.buenasTardes : t.buenasNoches}
          </h2>
          <p className="texto-ter text-sm">
            {t.resumenDe} <span className="texto font-medium">{formatearMes(mesActual, idioma)}</span>
            {' · '}{t.dia} {diaActual} {t.de} {diasDelMes}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-xs texto-ter">{t.mesTranscurrido}</p>
          <div className="w-32 fondo-input rounded-full h-2 mt-1 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-500"
              style={{ width: `${porcentajeMesTranscurrido}%` }}
            />
          </div>
          <p className="text-xs texto-ter mt-0.5">{porcentajeMesTranscurrido.toFixed(0)}%</p>
        </div>
      </div>

      {/* TARJETAS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-emerald-500/10 border border-emerald-500/10 rounded-2xl p-4 sm:p-5">
          <p className="text-xs texto-ter mb-1">{t.ingresosPrevistos}</p>
          <p className="text-xl sm:text-2xl font-bold text-emerald-400 font-mono">
            {formatearDinero(ingresosPresupuestados)} <span className="text-sm">€</span>
          </p>
        </div>

        <div className="bg-red-500/10 border border-red-500/10 rounded-2xl p-4 sm:p-5">
          <p className="text-xs texto-ter mb-1">{t.gastadoEsteMes}</p>
          <p className="text-xl sm:text-2xl font-bold text-red-400 font-mono">
            {formatearDinero(totalGastosMes)} <span className="text-sm">€</span>
          </p>
          <p className="text-xs texto-ter mt-1">
            {numGastosMes} {numGastosMes === 1 ? t.gastoRegistrado : t.gastosRegistrados}
          </p>
        </div>

        <div className={`border rounded-2xl p-4 sm:p-5 ${ahorroEstimado >= 0
          ? 'bg-blue-500/10 border-blue-500/10'
          : 'bg-orange-500/10 border-orange-500/10'
          }`}>
          <p className="text-xs texto-ter mb-1">{t.ahorroEstimado}</p>
          <p className={`text-xl sm:text-2xl font-bold font-mono ${ahorroEstimado >= 0 ? 'text-blue-400' : 'text-orange-400'}`}>
            {formatearDinero(ahorroEstimado)} <span className="text-sm">€</span>
          </p>
          {ingresosPresupuestados > 0 && (
            <p className="text-xs texto-ter mt-1">
              {t.tasa}: {((ahorroEstimado / ingresosPresupuestados) * 100).toFixed(0)}%
            </p>
          )}
        </div>
      </div>

      {/* BARRA PRESUPUESTO GLOBAL */}
      {gastosPresupuestados > 0 && (
        <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-semibold texto-sec">{t.presupuestoDelMes}</h3>
            <span className={`text-sm font-mono font-bold ${excedidoPresupuesto ? 'text-red-400' : 'texto-sec'}`}>
              {formatearDinero(totalGastosMes)} / {formatearDinero(gastosPresupuestados)} €
            </span>
          </div>

          <div className="relative w-full fondo-input rounded-full h-4 overflow-hidden">
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-[var(--texto-terciario)] z-10"
              style={{ left: `${porcentajeMesTranscurrido}%` }}
            />
            <div
              className={`h-full rounded-full transition-all ${excedidoPresupuesto
                ? 'bg-red-500'
                : porcentajePresupuesto > 80
                  ? 'bg-yellow-500'
                  : 'bg-emerald-500'
                }`}
              style={{ width: `${porcentajePresupuesto}%` }}
            />
          </div>

          <div className="flex justify-between mt-2 text-xs texto-ter">
            <span>{porcentajePresupuesto.toFixed(0)}% {t.gastado}</span>
            <span>
              {excedidoPresupuesto
                ? `${t.excedidoEn} ${formatearDinero(totalGastosMes - gastosPresupuestados)}€`
                : `${t.quedan} ${formatearDinero(gastosPresupuestados - totalGastosMes)}€`
              }
            </span>
          </div>

          {/* Desglose fijos vs variables */}
          <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t borde">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="texto-ter">{t.gastosFijos}</span>
                <span className="texto-sec font-mono">{formatearDinero(totalFijosGastados)} €</span>
              </div>
              <div className="w-full fondo-input rounded-full h-1.5 overflow-hidden">
                <div className="h-full rounded-full bg-blue-500/50" style={{
                  width: `${gastosPresupuestados > 0 ? (totalFijosGastados / gastosPresupuestados) * 100 : 0}%`
                }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="texto-ter">{t.gastosVariables}</span>
                <span className="texto-sec font-mono">{formatearDinero(totalVariablesGastados)} €</span>
              </div>
              <div className="w-full fondo-input rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-full rounded-full ${totalVariablesPresupuestado > 0 && totalVariablesGastados > totalVariablesPresupuestado
                    ? 'bg-red-500/50'
                    : 'bg-orange-500/50'
                    }`}
                  style={{
                    width: `${gastosPresupuestados > 0 ? (totalVariablesGastados / gastosPresupuestados) * 100 : 0}%`
                  }}
                />
              </div>
            </div>
          </div>

          {/* Indicador ritmo variables */}
          {totalVariablesPresupuestado > 0 && totalVariablesGastados > 0 && (
            <div className="mt-3">
              {(() => {
                const porcentajeVariables = (totalVariablesGastados / totalVariablesPresupuestado) * 100
                if (porcentajeVariables > porcentajeMesTranscurrido + 10) {
                  return (
                    <p className="text-xs text-yellow-400/70">
                      {t.variablesPorEncima} ({porcentajeVariables.toFixed(0)}% {t.gastado}, {porcentajeMesTranscurrido.toFixed(0)}% {t.delMes})
                    </p>
                  )
                }
                return (
                  <p className="text-xs text-emerald-400/70">
                    {t.variablesBajoControl} ({porcentajeVariables.toFixed(0)}% {t.gastado}, {porcentajeMesTranscurrido.toFixed(0)}% {t.delMes})
                  </p>
                )
              })()}
            </div>
          )}
        </div>
      )}

      {/* CATEGORÍAS DEL MES */}
      {resumenCategorias.length > 0 && (
        <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
          <h3 className="text-sm font-semibold texto-sec mb-4">{t.gastosPorCategoria}</h3>
          <div className="flex flex-col gap-3">
            {resumenCategorias.map((cat, i) => {
              const config = GASTOS.find(g => g.campo === cat._id)
              if (!config) return null

              const presupuestadoCat = presupuesto ? (presupuesto[cat._id] || 0) : 0
              const porcentajeCat = presupuestadoCat > 0
                ? Math.min((cat.total / presupuestadoCat) * 100, 100)
                : 0
              const excedidoCat = cat.total > presupuestadoCat && presupuestadoCat > 0
              const maxTotal = resumenCategorias[0].total

              return (
                <div key={cat._id}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{config.emoji}</span>
                      <span className="text-sm texto-sec">{nombreCol(config, idioma)}</span>
                      <span className="text-[10px] fondo-input texto-ter px-1.5 py-0.5 rounded-md">
                        {cat.count} {cat.count === 1 ? t.gastoRegistrado : t.gastosRegistrados}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono font-bold text-red-400">
                        {formatearDinero(cat.total)} €
                      </span>
                      {presupuestadoCat > 0 && (
                        <span className={`text-[10px] px-2 py-0.5 rounded-md ${excedidoCat
                          ? 'bg-red-500/20 text-red-400'
                          : porcentajeCat > 80
                            ? 'bg-yellow-500/20 text-yellow-400'
                            : 'bg-emerald-500/20 text-emerald-400'
                          }`}>
                          {excedidoCat
                            ? `+${formatearDinero(cat.total - presupuestadoCat)}€`
                            : `${porcentajeCat.toFixed(0)}%`
                          }
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="relative w-full fondo-input rounded-full h-2 overflow-hidden">
                    {presupuestadoCat > 0 && (
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-[var(--texto-terciario)] z-10"
                        style={{ left: `${Math.min((presupuestadoCat / maxTotal) * 100, 100)}%` }}
                      />
                    )}
                    <div
                      className={`h-full rounded-full transition-all ${excedidoCat
                        ? 'bg-red-500'
                        : porcentajeCat > 80
                          ? 'bg-yellow-500'
                          : 'bg-emerald-500'
                        }`}
                      style={{ width: `${(cat.total / maxTotal) * 100}%` }}
                    />
                  </div>

                  {presupuestadoCat > 0 && (
                    <p className="text-[10px] texto-ter mt-1 text-right">
                      {excedidoCat
                        ? `${t.excedidoEn} · ${t.presupuestado}: ${formatearDinero(presupuestadoCat)}€`
                        : `${t.quedan} ${formatearDinero(presupuestadoCat - cat.total)}€ ${t.de} ${formatearDinero(presupuestadoCat)}€`
                      }
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* MINI GRÁFICA */}
      {datosGrafica.length > 1 && (
        <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
          <h3 className="text-sm font-semibold texto-sec mb-4">{t.ultimosMeses}</h3>
          <div className="flex items-end gap-2 sm:gap-3 h-[170px]">
            {datosGrafica.map((d, i) => {
              const alturaIngresos = (d.ingresos / maxGrafica) * 100
              const alturaGastos = (d.gastos / maxGrafica) * 100
              const ahorro = d.ingresos - d.gastos

              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <div className="flex gap-0.5 sm:gap-1 items-end flex-1 w-full">
                    <div className="flex-1 flex flex-col justify-end items-center h-full">
                      <p className="text-[8px] sm:text-[9px] font-mono text-emerald-400/70 mb-0.5">
                        {formatearDinero(d.ingresos)}€
                      </p>
                      <div
                        className="w-full bg-emerald-500/40 rounded-t-md transition-all hover:bg-emerald-500/60"
                        style={{ height: `${alturaIngresos}%` }}
                        title={`${t.ingresos}: ${formatearDinero(d.ingresos)}€`}
                      />
                    </div>
                    <div className="flex-1 flex flex-col justify-end items-center h-full">
                      <p className="text-[8px] sm:text-[9px] font-mono text-red-400/70 mb-0.5">
                        {formatearDinero(d.gastos)}€
                      </p>
                      <div
                        className="w-full bg-red-500/40 rounded-t-md transition-all hover:bg-red-500/60"
                        style={{ height: `${alturaGastos}%` }}
                        title={`${t.gastos}: ${formatearDinero(d.gastos)}€`}
                      />
                    </div>
                  </div>
                  <p className={`text-[9px] sm:text-[10px] font-mono ${ahorro >= 0 ? 'text-emerald-500/70' : 'text-red-500/70'}`}>
                    {ahorro >= 0 ? '+' : ''}{formatearDinero(ahorro)}€
                  </p>
                  <p className="text-[9px] sm:text-[10px] texto-ter">{d.mes}</p>
                </div>
              )
            })}
          </div>

          <div className="flex gap-4 mt-3 justify-center">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm bg-emerald-500/40" />
              <span className="text-[10px] texto-ter">{t.ingresos}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm bg-red-500/40" />
              <span className="text-[10px] texto-ter">{t.gastoss}</span>
            </div>
          </div>
        </div>
      )}

      {/* ÚLTIMOS GASTOS */}
      <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-semibold texto-sec">{t.ultimosGastos}</h3>
          <button
            onClick={() => onCambiarVista('gastos')}
            className="text-xs text-emerald-400 hover:text-emerald-300 cursor-pointer transition-colors"
          >
            {t.verTodos}
          </button>
        </div>

        {gastosMes.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-3xl mb-2">🧾</p>
            <p className="texto-ter text-sm">{t.sinGastosEsteMes}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {gastosMes.map(gasto => {
              const cat = GASTOS.find(g => g.campo === gasto.categoria)
              return (
                <div
                  key={gasto._id}
                  className="flex justify-between items-center p-3 rounded-xl fondo-hover transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg fondo-input flex items-center justify-center text-sm">
                      {cat?.emoji || '📦'}
                    </div>
                    <div>
                      <p className="text-sm font-medium texto">{gasto.concepto}</p>
                      <p className="text-[10px] texto-ter">
                        {new Date(gasto.fecha).toLocaleDateString(idioma === 'es' ? 'es-ES' : 'en-US', {
                          day: 'numeric',
                          month: 'short'
                        })}
                        {' · '}{cat?.nombre || gasto.categoria}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm font-mono font-bold text-red-400">
                    -{formatearDinero(gasto.cantidad)} €
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ALERTAS */}
      <AlertasDashboard datos={datos} tasaAhorro={
        ingresosPresupuestados > 0
          ? (ahorroEstimado / ingresosPresupuestados) * 100
          : 0
      } />

      {/* ACCESOS RÁPIDOS */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <button
          onClick={() => onCambiarVista('gastos')}
          className="fondo-tarjeta border borde borde-hover rounded-2xl p-4 sm:p-5 text-left transition-all cursor-pointer group"
        >
          <p className="text-2xl mb-2 group-hover:translate-y-[-3px] transition-transform">🧾</p>
          <p className="text-sm font-medium texto">{t.anadirGasto}</p>
          <p className="text-xs texto-ter">{t.registraNuevoGasto}</p>
        </button>

        <button
          onClick={() => onCambiarVista('tabla')}
          className="fondo-tarjeta border borde borde-hover rounded-2xl p-4 sm:p-5 text-left transition-all cursor-pointer group"
        >
          <p className="text-2xl mb-2 group-hover:translate-y-[-3px] transition-transform">📋</p>
          <p className="text-sm font-medium texto">{t.editarPresupuesto}</p>
          <p className="text-xs texto-ter">{t.editarPresupuestoDesc}</p>
        </button>

        <button
          onClick={() => onCambiarVista('estadisticas')}
          className="fondo-tarjeta border borde borde-hover rounded-2xl p-4 sm:p-5 text-left transition-all cursor-pointer group"
        >
          <p className="text-2xl mb-2 group-hover:translate-y-[-3px] transition-transform">📈</p>
          <p className="text-sm font-medium texto">{t.verEstadisticas}</p>
          <p className="text-xs texto-ter">{t.verEstadisticasDesc}</p>
        </button>
      </div>
    </div>
  )
}

// ============================================================
// COMPONENTE: PANTALLA DE LOGIN / REGISTRO
// ============================================================

function PantallaAuth({ onLogin }) {
  const { t, idioma, cambiarIdioma, tema, cambiarTema } = useApp()
  const [modo, setModo] = useState('login')
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmarPassword, setConfirmarPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [cargandoDemo, setCargandoDemo] = useState(false)

  const validarEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

  const validarPassword = (pass) => {
    const requisitos = {
      longitud: pass.length >= 8,
      letra: /[a-zA-Z]/.test(pass),
      numero: /[0-9]/.test(pass)
    }
    return requisitos
  }

  const requisitosPassword = validarPassword(password)
  const passwordValida = Object.values(requisitosPassword).every(Boolean)

  const enviar = async (e) => {
    e.preventDefault()
    setError('')

    if (modo === 'registro') {
      if (!validarEmail(email)) {
        setError(t.emailInvalido || 'Email no válido')
        return
      }
      if (!passwordValida) {
        setError(t.passwordInsegura || 'La contraseña no cumple los requisitos')
        return
      }
      if (password !== confirmarPassword) {
        setError(t.passwordsNoCoinciden || 'Las contraseñas no coinciden')
        return
      }
    }

    setCargando(true)

    try {
      const url = modo === 'login'
        ? '/api/auth/login'
        : '/api/auth/registro'

      const body = modo === 'login'
        ? { email, password }
        : { nombre, email, password }

      const respuesta = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      const datos = await respuesta.json()

      if (!respuesta.ok) {
        const mensajes = {
          CAMPOS_REQUERIDOS: t.camposRequeridos || 'Todos los campos son obligatorios',
          EMAIL_EXISTENTE: t.emailExistente || 'Ya existe una cuenta con ese email',
          ERROR_CREAR_CUENTA: t.errorCrearCuenta || 'Ha ocurrido un error al crear la cuenta'
        }
        setError(mensajes[datos.mensaje] || datos.mensaje)
        setCargando(false)
        return
      }

      localStorage.setItem('token', datos.token)
      localStorage.setItem('usuario', JSON.stringify(datos.usuario))
      onLogin(datos.usuario, datos.token)
    } catch (err) {
      setError('Error de conexión con el servidor')
    } finally {
      setCargando(false)
    }
  }

  const entrarDemo = async () => {
    setError('')
    setCargandoDemo(true)

    try {
      const respuesta = await fetch('/api/auth/demo', {
        method: 'POST'
      })

      const datos = await respuesta.json()

      if (!respuesta.ok) {
        setError(datos.mensaje)
        setCargandoDemo(false)
        return
      }

      localStorage.setItem('token', datos.token)
      localStorage.setItem('usuario', JSON.stringify(datos.usuario))
      onLogin(datos.usuario, datos.token)
    } catch (err) {
      setError('Error de conexión con el servidor')
    } finally {
      setCargandoDemo(false)
    }
  }

  return (
    <div className="min-h-screen fondo-principal flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Controles tema e idioma */}
        <div className="flex justify-center gap-2 mb-6">
          <button
            onClick={cambiarTema}
            className="fondo-tarjeta border borde px-3 py-1.5 rounded-xl text-sm cursor-pointer transition-all hover:scale-105"
            title={tema === 'oscuro' ? 'Modo claro' : 'Modo oscuro'}
          >
            {tema === 'oscuro' ? '☀️' : '🌙'}
          </button>
          <button
            onClick={() => cambiarIdioma(idioma === 'es' ? 'en' : 'es')}
            className="fondo-tarjeta border borde px-3 py-1.5 rounded-xl text-sm cursor-pointer transition-all hover:scale-105"
          >
            {idioma === 'es' ? '🇬🇧 EN' : '🇪🇸 ES'}
          </button>
        </div>

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">💰</span>
          </div>
          <h1 className="text-2xl font-bold texto">{t.appNombre}</h1>
          <p className="texto-ter text-sm mt-1">{t.appDescripcion}</p>
        </div>

        {/* Formulario */}
        <div className="fondo-tarjeta border borde rounded-2xl p-6 sm:p-8">

          {/* Tabs */}
          <div className="flex gap-1 fondo-input p-1 rounded-xl mb-6">
            <button
              onClick={() => { setModo('login'); setError(''); setConfirmarPassword('') }}
              className={`flex-1 py-2 rounded-lg text-sm transition-all cursor-pointer ${modo === 'login'
                ? 'bg-emerald-500/20 texto font-medium'
                : 'texto-ter hover:texto-sec'
                }`}
            >
              {t.iniciarSesion}
            </button>
            <button
              onClick={() => { setModo('registro'); setError(''); setConfirmarPassword('') }}
              className={`flex-1 py-2 rounded-lg text-sm transition-all cursor-pointer ${modo === 'registro'
                ? 'bg-emerald-500/20 texto font-medium'
                : 'texto-ter hover:texto-sec'
                }`}
            >
              {t.crearCuenta}
            </button>
          </div>

          <form onSubmit={enviar} className="flex flex-col gap-4">

            {modo === 'registro' && (
              <div>
                <label className="text-xs texto-ter mb-1 block">{t.nombre}</label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder={t.tuNombre}
                  className="w-full fondo-input border borde p-3 rounded-xl text-sm outline-none focus:border-emerald-500/50 texto texto-ph transition-colors"
                  required
                />
              </div>
            )}

            <div>
              <label className="text-xs texto-ter mb-1 block">{t.email}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.tuEmail}
                className="w-full fondo-input border borde p-3 rounded-xl text-sm outline-none focus:border-emerald-500/50 texto texto-ph transition-colors"
                required
              />
            </div>

            <div>
              <label className="text-xs texto-ter mb-1 block">{t.password}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full fondo-input border borde p-3 rounded-xl text-sm outline-none focus:border-emerald-500/50 texto texto-ph transition-colors"
                required
              />
              {modo === 'registro' && password.length > 0 && (
                <div className="flex gap-3 mt-2">
                  <span className={`text-[10px] ${requisitosPassword.longitud ? 'text-emerald-400' : 'texto-ter'}`}>
                    {requisitosPassword.longitud ? '✓' : '○'} 8+ chars
                  </span>
                  <span className={`text-[10px] ${requisitosPassword.letra ? 'text-emerald-400' : 'texto-ter'}`}>
                    {requisitosPassword.letra ? '✓' : '○'} ABC
                  </span>
                  <span className={`text-[10px] ${requisitosPassword.numero ? 'text-emerald-400' : 'texto-ter'}`}>
                    {requisitosPassword.numero ? '✓' : '○'} 123
                  </span>
                </div>
              )}
            </div>

            {modo === 'registro' && (
              <div>
                <label className="text-xs texto-ter mb-1 block">{t.confirmarPassword || 'Confirmar contraseña'}</label>
                <input
                  type="password"
                  value={confirmarPassword}
                  onChange={(e) => setConfirmarPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full fondo-input border p-3 rounded-xl text-sm outline-none texto texto-ph transition-colors ${confirmarPassword.length > 0
                    ? password === confirmarPassword
                      ? 'border-emerald-500/50'
                      : 'border-red-500/50'
                    : 'borde'
                    }`}
                  required
                />
                {confirmarPassword.length > 0 && password !== confirmarPassword && (
                  <p className="text-[10px] text-red-400 mt-1">{t.passwordsNoCoinciden || 'Las contraseñas no coinciden'}</p>
                )}
              </div>
            )}


            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={cargando}
              className="bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/50 text-black font-semibold py-3 rounded-xl transition-all cursor-pointer text-sm"
            >
              {cargando ? '...' : modo === 'login' ? t.iniciarSesion : t.crearCuenta}
            </button>
          </form>

          {/* Separador */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-[var(--borde)]" />
            <span className="text-xs texto-ter">o</span>
            <div className="flex-1 h-px bg-[var(--borde)]" />
          </div>

          {/* Botón Demo */}
          <button
            onClick={entrarDemo}
            disabled={cargandoDemo}
            className="w-full bg-gradient-to-r from-purple-500/20 to-blue-500/20 hover:from-purple-500/30 hover:to-blue-500/30 border border-purple-500/20 texto py-3 rounded-xl transition-all cursor-pointer text-sm group"
          >
            {cargandoDemo ? (
              '...'
            ) : (
              <span className="flex items-center justify-center gap-2">
                <span className="text-lg group-hover:scale-110 transition-transform">🎮</span>
                <span>
                  <span className="font-semibold">{t.entrarDemo}</span>
                  <span className="texto-ter ml-1 hidden sm:inline">· {t.verDemo}</span>
                </span>
              </span>
            )}
          </button>
        </div>

        {/* Footer */}
        <p className="text-center text-xs texto-ter mt-6">
          <a href="https://nbatistadev.eu">nbatistadev ~ </a>{t.proyectoPortfolio}
        </p>
      </div>
    </div>
  )
}



// ============================================================
// COMPONENTE PRINCIPAL: APP
// ============================================================

function App() {
  const { t, idioma, cambiarIdioma, tema, cambiarTema } = useApp()
  const [meses, setMeses] = useState([])
  const [mesNuevo, setMesNuevo] = useState(() => {
    const ahora = new Date()
    return `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`
  })
  const [anioFiltro, setAnioFiltro] = useState('')
  const [vista, setVista] = useState('dashboard')
  const [menuAbierto, setMenuAbierto] = useState(null)
  const [menuMovil, setMenuMovil] = useState(false)
  const [notificacion, setNotificacion] = useState(null)
  const [confirmacion, setConfirmacion] = useState(null)
  const [aniosDisponibles, setAniosDisponibles] = useState([])
  const [importando, setImportando] = useState(false)

  // Auth
  const [usuario, setUsuario] = useState(null)
  const [token, setToken] = useState(null)
  const [verificandoSesion, setVerificandoSesion] = useState(true)

  // Auto-login al cargar
  useEffect(() => {
    const tokenGuardado = localStorage.getItem('token')
    if (tokenGuardado) {
      fetch('/api/auth/verificar', {
        headers: { Authorization: `Bearer ${tokenGuardado}` }
      })
        .then(res => {
          if (res.ok) return res.json()
          throw new Error('Token inválido')
        })
        .then(datos => {
          setUsuario(datos)
          setToken(tokenGuardado)
        })
        .catch(() => {
          localStorage.removeItem('token')
          localStorage.removeItem('usuario')
        })
        .finally(() => setVerificandoSesion(false))
    } else {
      setVerificandoSesion(false)
    }
  }, [])

  useEffect(() => {
    obtenerAnios()
  }, [token, meses])

  useEffect(() => {
    if (token) obtenerMeses()
  }, [anioFiltro, token])

  useEffect(() => {
    const cerrar = () => setMenuAbierto(null)
    document.addEventListener('click', cerrar)
    return () => document.removeEventListener('click', cerrar)
  }, [])

  // Cerrar menú móvil al cambiar de vista
  useEffect(() => {
    setMenuMovil(false)
  }, [vista])

  const iniciarSesion = (usr, tkn) => {
    setUsuario(usr)
    setToken(tkn)
    setVista('dashboard')
  }

  const cerrarSesion = () => {
    setUsuario(null)
    setToken(null)
    setMeses([])
    localStorage.removeItem('token')
    localStorage.removeItem('usuario')
  }

  const obtenerAnios = async () => {
    if (!token) return
    try {
      const respuesta = await fetch('/api/meses', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (respuesta.status === 401) return
      const datos = await respuesta.json()
      const anios = [...new Set(datos.map(m => m.mes.split('-')[0]))].sort().reverse()
      setAniosDisponibles(anios)
    } catch (error) {
      console.log('Error:', error)
    }
  }

  const obtenerMeses = async () => {
    if (!token) return
    try {
      const url = anioFiltro
        ? `/api/meses?anio=${anioFiltro}`
        : '/api/meses'
      const respuesta = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (respuesta.status === 401) { cerrarSesion(); return }
      const datos = await respuesta.json()
      setMeses(datos)
    } catch (error) {
      console.log('Error:', error)
    }
  }

  const crearMes = async (copiarDe = null) => {
    if (!mesNuevo) return

    // Comprobar si ya existe ANTES de hacer la petición
    if (meses.some(m => m.mes === mesNuevo)) {
      setNotificacion({ mensaje: t.mesYaExiste, tipo: 'error', duration: 3000 })
      return
    }

    try {
      const body = { mes: mesNuevo }
      if (copiarDe) body.copiarDe = copiarDe

      const respuesta = await fetch('/api/meses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      })

      if (!respuesta.ok) {
        setNotificacion({ mensaje: t.errorGeneral, tipo: 'error', duration: 3000 })
        return
      }

      const nuevo = await respuesta.json()
      setMeses([...meses, nuevo].sort((a, b) => a.mes.localeCompare(b.mes)))
      setNotificacion({ mensaje: t.mesCreado, tipo: 'ok', duration: 3000 })
    } catch (error) {
      setNotificacion({ mensaje: t.errorGeneral, tipo: 'error', duration: 3000 })
    }
  }

  const duplicarMes = (mesOrigen) => {
    const [anio, num] = mesOrigen.mes.split('-').map(Number)
    let sigMes = num + 1
    let sigAnio = anio
    if (sigMes > 12) {
      sigMes = 1
      sigAnio++
    }
    const nuevoMesStr = `${sigAnio}-${String(sigMes).padStart(2, '0')}`
    setMesNuevo(nuevoMesStr)

    // Pequeño delay para que se actualice el estado
    setTimeout(() => {
      crearMesConCopia(nuevoMesStr, mesOrigen._id)
    }, 100)
  }

  const crearMesConCopia = async (mes, copiarDe) => {
    try {
      const respuesta = await fetch('/api/meses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ mes, copiarDe })
      })

      if (!respuesta.ok) {
        setNotificacion({ mensaje: t.mesYaExiste, tipo: 'error', duration: 3000 })
        return
      } else {
        setNotificacion({ mensaje: t.mesDuplicado, tipo: 'ok', duration: 3000 })
      }

      const nuevo = await respuesta.json()
      setMeses(prev => [...prev, nuevo].sort((a, b) => a.mes.localeCompare(b.mes)))
      setMesNuevo('')
    } catch (error) {
      console.log('Error:', error)
    }
  }

  const actualizarCelda = async (mesId, campo, valor) => {
    try {
      const respuesta = await fetch(`/api/meses/${mesId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ [campo]: valor })
      })
      if (respuesta.status === 401) { cerrarSesion(); return }
      const mesActualizado = await respuesta.json()
      setMeses(meses.map(m => m._id === mesId ? mesActualizado : m))
    } catch (error) {
      console.log('Error:', error)
    }
  }

  const eliminarMes = async (id) => {
    setConfirmacion({
      mensaje: t.confirmarEliminarMes,
      accion: async () => {
        try {
          await fetch(`/api/meses/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
          })
          setMeses(meses.filter(m => m._id !== id))
          setNotificacion({ mensaje: t.mesEliminado, tipo: 'ok', duration: 3000 })
        } catch (error) {
          console.log('Error:', error)
        }
      }
    })

  }

  // Cálculos globales
  const totalIngresos = meses.reduce((sum, m) => sum + calcularIngresos(m), 0)
  const totalGastos = meses.reduce((sum, m) => sum + calcularGastos(m), 0)
  const totalAhorro = totalIngresos - totalGastos

  // Pantalla de carga mientras verifica sesión
  if (verificandoSesion) {
    return (
      <div className="min-h-screen fondo-principal flex items-center justify-center">
        <div className="text-center">
          <p className="text-4xl mb-3 animate-pulse">💰</p>
          <p className="texto-ter">{t.cargando}</p>
        </div>
      </div>
    )
  }
  function PanelPerfil({ usuario, cerrarSesion }) {
    const { t, idioma } = useApp()
    const [nombre, setNombre] = useState(usuario.nombre)
    const [email, setEmail] = useState(usuario.email)
    const [mensaje, setMensaje] = useState('')
    const [error, setError] = useState('')

    const [passwordActual, setPasswordActual] = useState('')
    const [nuevaPassword, setNuevaPassword] = useState('')
    const [confirmarPassword, setConfirmarPassword] = useState('')
    const [mensajePassword, setMensajePassword] = useState('')
    const [errorPassword, setErrorPassword] = useState('')

    const [confirmarEliminar, setConfirmarEliminar] = useState('')
    const [mostrarEliminar, setMostrarEliminar] = useState(false)

    const esDemo = usuario.email === 'demo@misgastos.com'
    const palabraConfirmacion = idioma === 'es' ? 'ELIMINAR' : 'DELETE'

    const guardarPerfil = async () => {
      setMensaje('')
      setError('')
      try {
        const res = await fetch(`/api/usuario/perfil`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
          body: JSON.stringify({ nombre, email })
        })
        const data = await res.json()
        if (res.ok) {
          setUsuario({ ...usuario, nombre: data.nombre, email: data.email })
          setMensaje(t.perfilActualizado)
          setNotificacion({ mensaje: t.perfilActualizado, tipo: 'ok', duration: 3000 })
          setTimeout(() => setMensaje(''), 3000)
        } else {
          setError(data.mensaje)
        }
      } catch (e) {
        setError('Error de conexión')
        console.log(e)
      }
    }

    const cambiarPassword = async () => {
      setMensajePassword('')
      setErrorPassword('')
      if (nuevaPassword !== confirmarPassword) {
        setErrorPassword(t.passwordNoCoincide)
        return
      }
      try {
        const res = await fetch(`/api/usuario/password`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
          body: JSON.stringify({ passwordActual, nuevaPassword })
        })
        const data = await res.json()
        if (res.ok) {
          setMensajePassword(t.passwordCambiada)
          setNotificacion({ mensaje: t.passwordCambiada, tipo: 'ok', duration: 3000 })
          setPasswordActual('')
          setNuevaPassword('')
          setConfirmarPassword('')
          setTimeout(() => setMensajePassword(''), 3000)
        } else {
          setErrorPassword(data.mensaje)
        }
      } catch (e) {
        setErrorPassword('Error de conexión')
        console.log(e)
      }
    }

    const eliminarCuenta = async () => {
      if (confirmarEliminar !== palabraConfirmacion) return
      try {
        const res = await fetch(`/api/usuario/cuenta`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        })
        if (res.ok) {
          setNotificacion({ mensaje: t.cuentaEliminada, tipo: 'warning', duration: 2000 })
          setTimeout(() => cerrarSesion(), 2010)
        }
      } catch (e) {
        setError('Error de conexión')
        console.log(e)
      }
    }

    return (
      <div className="flex flex-col gap-6 pagina-transicion">
        <h2 className="text-xl font-bold texto">{t.miPerfil}</h2>

        {/* Info general */}
        <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 bg-emerald-500/20 rounded-2xl flex items-center justify-center text-2xl">
              {nombre.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-bold texto text-lg">{nombre}</p>
              <p className="text-sm texto-ter">{email}</p>
              <p className="text-xs texto-ter mt-1">
                {t.miembroDesde} {new Date(usuario.createdAt).toLocaleDateString(idioma === 'es' ? 'es-ES' : 'en-US', { year: 'numeric', month: 'long' })}
              </p>
            </div>
          </div>
        </div>

        {/* Editar perfil */}
        <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
          <h3 className="text-sm font-semibold texto-sec mb-4">{t.editarPerfil}</h3>
          <div className="flex flex-col gap-3 max-w-md">
            <div>
              <label className="text-xs texto-ter mb-1 block">{t.nombreUsuario}</label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                disabled={esDemo}
                className="w-full fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none texto transition-colors disabled:opacity-50"
              />
            </div>
            <div>
              <label className="text-xs texto-ter mb-1 block">{t.emailUsuario}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={esDemo}
                className="w-full fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none texto transition-colors disabled:opacity-50"
              />
            </div>
            {mensaje && <p className="text-xs text-emerald-400">{mensaje}</p>}
            {error && <p className="text-xs text-red-400">{error}</p>}
            {!esDemo && (
              <button
                onClick={guardarPerfil}
                disabled={!nombre.trim() || !email.trim()}
                className="self-start px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t.guardarCambios}
              </button>
            )}
          </div>
        </div>

        {/* Cambiar contraseña */}
        {!esDemo && (
          <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
            <h3 className="text-sm font-semibold texto-sec mb-4">{t.cambiarPassword}</h3>
            <div className="flex flex-col gap-3 max-w-md">
              <div>
                <label className="text-xs texto-ter mb-1 block">{t.passwordActual}</label>
                <input
                  type="password"
                  value={passwordActual}
                  onChange={(e) => setPasswordActual(e.target.value)}
                  className="w-full fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none texto transition-colors"
                />
              </div>
              <div>
                <label className="text-xs texto-ter mb-1 block">{t.nuevaPassword}</label>
                <input
                  type="password"
                  value={nuevaPassword}
                  onChange={(e) => setNuevaPassword(e.target.value)}
                  className="w-full fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none texto transition-colors"
                />
              </div>
              <div>
                <label className="text-xs texto-ter mb-1 block">{t.confirmarNuevaPassword}</label>
                <input
                  type="password"
                  value={confirmarPassword}
                  onChange={(e) => setConfirmarPassword(e.target.value)}
                  className="w-full fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none texto transition-colors"
                />
              </div>
              {mensajePassword && <p className="text-xs text-emerald-400">{mensajePassword}</p>}
              {errorPassword && <p className="text-xs text-red-400">{errorPassword}</p>}
              <button
                onClick={cambiarPassword}
                disabled={!passwordActual || !nuevaPassword || !confirmarPassword}
                className="self-start px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t.cambiarPassword}
              </button>
            </div>
          </div>
        )}

        {/* Gestion de datos */}
        <div className="fondo-tarjeta border borde rounded-2xl p-4 sm:p-6">
          <h3 className="text-sm font-semibold texto-sec mb-4">{t.gestionDatos || 'Gestión de datos'}</h3>

          <div className="flex flex-col lg:flex-row gap-4">

            {/* Exportar */}
            <div className="flex-1 flex flex-col gap-2">
              <p className="text-xs font-semibold texto-ter uppercase tracking-wide">{t.exportar || 'Exportar'}</p>
              <div className="flex flex-col sm:flex-row gap-3 flex-1">

                {/* CSV */}
                <div className="flex-1 fondo-input border borde rounded-xl p-4 flex flex-col">
                  <p className="texto font-medium text-sm mb-1">📊 {t.exportarCSV}</p>
                  <p className="text-xs texto-ter mb-3">{t.exportarCSVDesc}</p>
                  <div className="mt-auto">
                    <button
                      onClick={async () => {
                        try {
                          const token = localStorage.getItem('token')
                          const [resMeses, resGastos] = await Promise.all([
                            fetch('/api/meses', { headers: { Authorization: `Bearer ${token}` } }),
                            fetch('/api/gastos', { headers: { Authorization: `Bearer ${token}` } })
                          ])
                          const meses = await resMeses.json()
                          const gastos = await resGastos.json()

                          if (!meses.length && !gastos.length) {
                            setError(t.sinDatosExportar)
                            return
                          }

                          // CSV Presupuestos
                          if (meses.length) {
                            const cabecerasMes = idioma === 'es'
                              ? 'Mes,Nómina,Extras,Alquiler,Agua,Luz,Internet,Suscripciones,Gasolina,Compra,Mascota,Restaurantes,Otros,Notas'
                              : 'Month,Salary,Extras,Rent,Water,Electricity,Internet,Subscriptions,Gas,Groceries,Pet,Restaurants,Others,Notes'
                            const filasMes = meses.map(m => {
                              return `${m.mes},${m.nomina},${m.extras},${m.alquiler},${m.agua},${m.luz},${m.internet},${m.suscripciones},${m.gasolina},${m.compra},${m.mascota},${m.restaurantes},${m.otros},"${m.notas || ''}"`
                            })
                            const csvMeses = cabecerasMes + '\n' + filasMes.join('\n')
                            const blobM = new Blob(['\uFEFF' + csvMeses], { type: 'text/csv;charset=utf-8;' })
                            const linkM = document.createElement('a')
                            linkM.href = URL.createObjectURL(blobM)
                            linkM.download = `presupuestos_${usuario.nombre}.csv`
                            linkM.click()
                          }

                          // CSV Gastos
                          if (gastos.length) {
                            const cabecerasGasto = idioma === 'es'
                              ? 'Fecha,Concepto,Categoría,Cantidad'
                              : 'Date,Concept,Category,Amount'
                            const filasGasto = gastos.map(g => {
                              const fecha = new Date(g.fecha).toLocaleDateString(idioma === 'es' ? 'es-ES' : 'en-US')
                              return `${fecha},"${g.concepto}",${g.categoria},${g.cantidad.toFixed(2)}`
                            })
                            const csvGastos = cabecerasGasto + '\n' + filasGasto.join('\n')
                            const blobG = new Blob(['\uFEFF' + csvGastos], { type: 'text/csv;charset=utf-8;' })
                            const linkG = document.createElement('a')
                            linkG.href = URL.createObjectURL(blobG)
                            linkG.download = `gastos_${usuario.nombre}.csv`
                            linkG.click()
                          }

                        } catch (e) {
                          console.log(e)
                          setError('Error de conexión')
                        }
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded-xl transition-colors cursor-pointer"
                    >
                      📤 {t.exportarCSV}
                    </button>
                  </div>
                </div>

                {/* Exportar JSON */}
                <div className="flex-1 fondo-input border borde rounded-xl p-4 flex flex-col">
                  <p className="texto font-medium text-sm mb-1">🗂️ {t.exportarJSON}</p>
                  <p className="text-xs texto-ter mb-3">{t.exportarJSONDesc}</p>
                  <div className="mt-auto">
                    <button
                      onClick={async () => {
                        try {
                          const token = localStorage.getItem('token')
                          const [resMeses, resGastos] = await Promise.all([
                            fetch('/api/meses', { headers: { Authorization: `Bearer ${token}` } }),
                            fetch('/api/gastos', { headers: { Authorization: `Bearer ${token}` } })
                          ])
                          const meses = await resMeses.json()
                          const gastos = await resGastos.json()

                          if (!meses.length && !gastos.length) {
                            setError(t.sinDatosExportar)
                            return
                          }

                          const datos = {
                            usuario: { nombre: usuario.nombre, email: usuario.email },
                            exportadoEl: new Date().toISOString(),
                            presupuestos: meses,
                            gastos: gastos
                          }

                          const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' })
                          const link = document.createElement('a')
                          link.href = URL.createObjectURL(blob)
                          link.download = `backup_${usuario.nombre}.json`
                          link.click()

                        } catch (e) {
                          console.log(e)
                          setError('Error de conexión')
                        }
                      }}
                      className="px-4 py-2 bg-amber-600 hover:bg-blue-700 text-white text-sm rounded-xl transition-colors cursor-pointer"
                    >
                      📤 {t.exportarJSON}
                    </button>
                  </div>
                </div>
              </div>
            </div>




            {/* Importar JSON */}
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold texto-ter uppercase tracking-wide">{t.importar || 'Importar'}</p>
              <div className="flex-1 fondo-input border borde rounded-xl p-4 flex flex-col">
                <p className="texto font-medium text-sm mb-1">🔃 {t.importarJSON || 'Importar backup'}</p>
                <p className="text-xs texto-ter mb-3">{t.importarJSONDesc || 'Restaura tus datos desde un archivo JSON'}</p>
                <input
                  type="file"
                  accept=".json"
                  id="importar-json"
                  className="hidden"
                  onChange={async (e) => {
                    const archivo = e.target.files[0]
                    if (!archivo) return

                    if (!archivo.name.endsWith('.json')) {
                      setNotificacion({ mensaje: t.archivoInvalido, tipo: 'error', duration: 3000 })
                      e.target.value = ''
                      return
                    }

                    try {
                      const texto = await archivo.text()
                      let datos

                      try {
                        datos = JSON.parse(texto)
                      } catch {
                        setNotificacion({ mensaje: t.jsonInvalido, tipo: 'error', duration: 3000 })
                        e.target.value = ''
                        return
                      }

                      if (!datos.presupuestos || !datos.gastos || !Array.isArray(datos.presupuestos) || !Array.isArray(datos.gastos)) {
                        setNotificacion({ mensaje: t.archivoInvalido, tipo: 'error', duration: 3000 })
                        e.target.value = ''
                        return
                      }

                      setConfirmacion({
                        mensaje: t.confirmarImportar || 'Esto reemplazará todos tus datos actuales. ¿Continuar?',
                        accion: async () => {
                          try {
                            setImportando(true)
                            const token = localStorage.getItem('token')

                            await Promise.all([
                              fetch('/api/meses/todos', { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }),
                              fetch('/api/gastos/todos', { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
                            ])

                            await fetch('/api/meses/importar', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                              body: JSON.stringify({ presupuestos: datos.presupuestos })
                            })

                            for (const gasto of datos.gastos) {
                              const { _id, userId, __v, ...datosGasto } = gasto
                              await fetch('/api/gastos', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                body: JSON.stringify(datosGasto)
                              })
                            }

                            setImportando(false)
                            setNotificacion({ mensaje: t.importarExito || 'Datos importados correctamente ✓', tipo: 'ok', duration: 3000 })
                            window.location.reload()
                          } catch (err) {
                            setImportando(false)
                            setNotificacion({ mensaje: t.errorImportar, tipo: 'error', duration: 3000 })
                          }
                        },
                        cancelar: () => {
                          setImportando(false)
                        }
                      })
                    } catch (err) {
                      setNotificacion({ mensaje: t.errorImportar, tipo: 'error', duration: 3000 })
                    }

                    e.target.value = ''
                  }}
                />
                <div className="mt-auto">
                  <button
                    onClick={() => document.getElementById('importar-json').click()}
                    className={`px-4 py-2 bg-blue-600 hover:bg-amber-700 text-white text-sm rounded-xl transition-colors ${esDemo ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                    disabled={esDemo}
                  >
                    📤 {t.importarJSON || 'Importar backup'}
                  </button>
                  {esDemo && <p className="text-xs texto-ter mt-2">{t.noDisponibleDemo || 'No disponible en modo demo'}</p>}
                </div>
              </div>
            </div></div></div>




        {/* Eliminar cuenta */}
        <div className="fondo-tarjeta border border-red-500/20 rounded-2xl p-4 sm:p-6">
          <button
            onClick={() => !esDemo && setMostrarEliminar(!mostrarEliminar)}
            className={`text-sm font-semibold text-red-400 ${esDemo ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            title={esDemo ? (t.noDisponibleDemo || 'No disponible en modo demo') : ''}
          >
            {t.eliminarCuenta} {!esDemo && (mostrarEliminar ? '▲' : '▼')}
          </button>
          {esDemo && (
            <p className="text-xs texto-ter mt-2">{t.noDisponibleDemo || 'No disponible en modo demo'}</p>
          )}
          {!esDemo && mostrarEliminar && (
            <div className="mt-4 flex flex-col gap-3 max-w-md">
              <p className="text-xs texto-ter">{t.eliminarCuentaTexto}</p>
              <div>
                <label className="text-xs texto-ter mb-1 block">{t.confirmarEliminar} ({palabraConfirmacion})</label>
                <input
                  type="text"
                  value={confirmarEliminar}
                  onChange={(e) => setConfirmarEliminar(e.target.value)}
                  className="w-full fondo-input border border-red-500/20 px-3 py-2 rounded-xl text-sm outline-none texto transition-colors"
                  placeholder={palabraConfirmacion}
                />
              </div>
              <button
                onClick={eliminarCuenta}
                disabled={confirmarEliminar !== palabraConfirmacion}
                className="self-start px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t.eliminarCuenta}
              </button>
            </div>
          )}
        </div>

      </div >
    )
  }
  if (!usuario || !token) {
    return <PantallaAuth onLogin={iniciarSesion} />
  }
  return (

    <div className="min-h-screen fondo-principal texto">
      {notificacion && (
        <Notificacion
          mensaje={notificacion.mensaje}
          tipo={notificacion.tipo}
          onCerrar={() => setNotificacion(null)}
          duration={notificacion.duration}
        />
      )}
      {confirmacion && (
        <ModalConfirm
          mensaje={confirmacion.mensaje}
          onConfirmar={() => {
            confirmacion.accion()
            setConfirmacion(null)
          }}
          onCancelar={() => setConfirmacion(null)}
        />
      )}
      {/* HEADER */}
      <header className="fondo-tarjeta border-b borde sticky top-0 z-50">
        <div className="max-w-[1800px] mx-auto px-4 sm:px-6">

          {/* Fila principal */}
          <div className="flex justify-between items-center h-14">

            {/* Logo + usuario */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-emerald-500/20 rounded-xl flex items-center justify-center">
                <span className="text-lg">💰</span>
              </div>
              <div className="hidden sm:block">
                <h1 className="font-bold text-sm leading-tight texto">{t.appNombre}</h1>
                <p className="text-[10px] texto-ter">
                  {usuario.nombre}
                  {usuario.email === 'demo@misgastos.com' && (
                    <span className="ml-1 text-purple-400/70">({t.demo})</span>
                  )}
                </p>
              </div>
            </div>

            {/* Navegación desktop */}
            <div className="hidden md:flex gap-1 fondo-input p-1 rounded-xl">
              {[
                { id: 'dashboard', nombre: t.inicio },
                { id: 'tabla', nombre: t.presupuesto },
                { id: 'gastos', nombre: t.gastos },
                { id: 'estadisticas', nombre: t.estadisticas },
                { id: 'perfil', nombre: t.perfil }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setVista(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer whitespace-nowrap ${vista === tab.id
                    ? 'bg-emerald-500/20 texto font-medium'
                    : 'texto-ter hover:texto-sec'
                    }`}
                >
                  {tab.nombre}
                </button>
              ))}
            </div>

            {/* Controles derecha */}
            <div className="flex items-center gap-1.5">
              {/* Tema */}
              <button
                onClick={cambiarTema}
                className="w-8 h-8 rounded-lg fondo-input flex items-center justify-center cursor-pointer transition-all hover:scale-105 text-sm"
                title={tema === 'oscuro' ? 'Light mode' : 'Dark mode'}
              >
                {tema === 'oscuro' ? '☀️' : '🌙'}
              </button>

              {/* Idioma */}
              <button
                onClick={() => cambiarIdioma(idioma === 'es' ? 'en' : 'es')}
                className="h-8 px-2 rounded-lg fondo-input flex items-center justify-center cursor-pointer transition-all hover:scale-105 text-xs font-medium texto-sec"
              >
                {idioma === 'es' ? '🇬🇧' : '🇪🇸'}
              </button>

              {/* Cerrar sesión */}
              <button
                onClick={cerrarSesion}
                className="hidden sm:flex h-8 px-2 rounded-lg fondo-input items-center justify-center cursor-pointer transition-all hover:scale-105 text-xs texto-ter hover:text-red-400"
                title={t.cerrarSesion}
              >
                🚪
              </button>

              {/* Botón menú móvil */}
              <button
                onClick={() => setMenuMovil(!menuMovil)}
                className="md:hidden w-8 h-8 rounded-lg fondo-input flex items-center justify-center cursor-pointer transition-all text-sm"
              >
                {menuMovil ? '✕' : '☰'}
              </button>
            </div>
          </div>

          {/* Menú móvil desplegable */}
          {menuMovil && (
            <div className="md:hidden border-t borde py-2 pb-3">
              <div className="flex flex-col gap-1">
                {[
                  { id: 'dashboard', nombre: t.inicio },
                  { id: 'tabla', nombre: t.presupuesto },
                  { id: 'gastos', nombre: t.gastos },
                  { id: 'estadisticas', nombre: t.estadisticas },
                  { id: 'perfil', nombre: t.perfil }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setVista(tab.id)}
                    className={`px-4 py-2.5 rounded-xl text-sm text-left transition-all cursor-pointer ${vista === tab.id
                      ? 'bg-emerald-500/20 texto font-medium'
                      : 'texto-sec fondo-hover'
                      }`}
                  >
                    {tab.nombre}
                  </button>
                ))}

                {/* Info usuario + cerrar sesión en móvil */}
                <div className="border-t borde mt-1 pt-2 px-4 flex justify-between items-center">
                  <div>
                    <p className="text-sm texto">{usuario.nombre}</p>
                    <p className="text-[10px] texto-ter">{usuario.email}</p>
                  </div>
                  <button
                    onClick={cerrarSesion}
                    className="text-xs texto-ter hover:text-red-400 cursor-pointer transition-colors px-3 py-1.5 rounded-lg fondo-input"
                  >
                    {t.cerrarSesion}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-[1800px] mx-auto p-4 sm:p-6">
        {/* ==================== VISTA DASHBOARD ==================== */}
        {vista === 'dashboard' && (
          <Dashboard meses={meses} onCambiarVista={setVista} token={token} />
        )}

        {vista !== 'dashboard' && (
          <>
            {/* TARJETAS RESUMEN */}
            {vista !== 'perfil' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 pagina-transicion">
                <div className="fondo-tarjeta border borde rounded-2xl p-5">
                  <p className="text-xs texto-ter mb-1">{t.totalIngresos}</p>
                  <p className="text-2xl font-bold text-emerald-400 font-mono">
                    {formatearDinero(meses.reduce((sum, m) =>
                      sum + INGRESOS.reduce((s, col) => s + (m[col.campo] || 0), 0), 0
                    ))} <span className="text-sm">€</span>
                  </p>
                </div>
                <div className="fondo-tarjeta border borde rounded-2xl p-5">
                  <p className="text-xs texto-ter mb-1">{t.totalGastos}</p>
                  <p className="text-2xl font-bold text-red-400 font-mono">
                    {formatearDinero(meses.reduce((sum, m) =>
                      sum + GASTOS.reduce((s, col) => s + (m[col.campo] || 0), 0), 0
                    ))} <span className="text-sm">€</span>
                  </p>
                </div>
                <div className="fondo-tarjeta border borde rounded-2xl p-5">
                  <p className="text-xs texto-ter mb-1">{t.ahorroMedia}</p>
                  <p className={`text-2xl font-bold font-mono ${meses.reduce((sum, m) =>
                    sum + INGRESOS.reduce((s, col) => s + (m[col.campo] || 0), 0)
                    - GASTOS.reduce((s, col) => s + (m[col.campo] || 0), 0), 0
                  ) >= 0 ? 'text-blue-400' : 'text-orange-400'
                    }`}>
                    {formatearDinero(meses.reduce((sum, m) =>
                      sum + INGRESOS.reduce((s, col) => s + (m[col.campo] || 0), 0)
                      - GASTOS.reduce((s, col) => s + (m[col.campo] || 0), 0), 0
                    ))} <span className="text-sm">€</span>
                  </p>
                </div>
              </div>
            )}
            {/* CONTENIDO SEGÚN VISTA */}

            {/* ==================== VISTA ESTADÍSTICAS ==================== */}
            {vista === 'estadisticas' && (
              <PanelEstadisticas meses={meses} />
            )}
            {/* ==================== VISTA PERFIL ==================== */}

            {vista === 'perfil' && <PanelPerfil usuario={usuario} cerrarSesion={cerrarSesion} />}

            {/* ==================== VISTA GASTOS ==================== */}
            {vista === 'gastos' && (
              <PanelGastos meses={meses} token={token} setConfirmacion={setConfirmacion} setNotificacion={setNotificacion} />)}

            {/* ==================== VISTA TABLA ==================== */}
            {vista === 'tabla' && (<>

              {/* CONTROLES */}
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4 pagina-transicion">
                <div className="flex flex-wrap gap-2">
                  <select
                    value={mesNuevo.split('-')[0] || new Date().getFullYear().toString()}
                    onChange={(e) => {
                      const mes = mesNuevo.split('-')[1] || '01'
                      setMesNuevo(`${e.target.value}-${mes}`)
                    }}
                    className="fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none focus:border-emerald-500/50 texto cursor-pointer transition-colors"
                  >
                    {[...Array(5)].map((_, i) => {
                      const anio = new Date().getFullYear() - 2 + i
                      return <option key={anio} value={anio}>{anio}</option>
                    })}
                  </select>
                  <select
                    value={mesNuevo.split('-')[1] || '01'}
                    onChange={(e) => {
                      const anio = mesNuevo.split('-')[0] || new Date().getFullYear().toString()
                      setMesNuevo(`${anio}-${e.target.value}`)
                    }}
                    className="fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none focus:border-emerald-500/50 texto cursor-pointer transition-colors"
                  >
                    {[...Array(12)].map((_, i) => {
                      const num = String(i + 1).padStart(2, '0')
                      const fecha = new Date(2024, i)
                      const nombre = fecha.toLocaleDateString(idioma === 'es' ? 'es-ES' : 'en-US', { month: 'long' })
                      return <option key={num} value={num}>{nombre.charAt(0).toUpperCase() + nombre.slice(1)}</option>
                    })}
                  </select>
                  <button
                    onClick={() => crearMes()}
                    className="bg-emerald-500 hover:bg-emerald-400 text-black px-4 py-2 rounded-xl text-sm font-medium cursor-pointer transition-all"
                  >
                    {t.anadirMes}
                  </button>
                </div>

                <div className="flex gap-2">
                  <select
                    value={anioFiltro}
                    onChange={(e) => setAnioFiltro(e.target.value)}
                    className="fondo-input border borde px-3 py-2 rounded-xl text-sm outline-none texto cursor-pointer transition-colors"
                  >
                    <option value="">{t.todos}</option>
                    {aniosDisponibles.map(anio => (
                      <option key={anio} value={anio}>{anio}</option>
                    ))}
                  </select>
                </div>
              </div>

              {meses.length === 0 ? (
                <div className="fondo-tarjeta border borde rounded-2xl p-10 text-center">
                  <p className="text-4xl mb-3">📋</p>
                  <p className="texto-sec text-lg font-medium mb-1">{t.sinMeses}</p>
                  <p className="texto-ter text-sm">{t.seleccionaMes}</p>
                </div>
              ) : (
                <div className="fondo-tarjeta border borde rounded-2xl overflow-hidden  pagina-transicion">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr>
                          <th className="p-2 border-b border-r borde texto-ter text-xs sticky left-0 fondo-tarjeta z-10 font-medium text-left" rowSpan={2}>
                            {t.mes}
                          </th>
                          {INGRESOS.map(col => (
                            <th key={col.campo} className="p-2 border-b border-r borde text-emerald-400 text-xs font-medium">
                              <span className="hidden sm:inline">{col.emoji} {nombreCol(col, idioma)}</span>
                              <span className="sm:hidden">{col.emoji}</span>
                            </th>
                          ))}
                          <th className="p-2 border-b border-r borde text-emerald-400 text-xs font-medium" rowSpan={2}>
                            <span className="hidden sm:inline">💰 {t.total}</span>
                            <span className="sm:hidden">💰</span>
                          </th>
                          {GASTOS.map(col => (
                            <th key={col.campo} className="p-2 border-b border-r borde text-red-400 text-xs font-medium">
                              <span title={nombreCol(col, idioma)}>{col.emoji}</span>
                              <span className="hidden lg:inline text-[10px] ml-1">{nombreCol(col, idioma)}</span>
                            </th>
                          ))}
                          <th className="p-2 border-b border-r borde text-red-400 text-xs font-medium" rowSpan={2}>
                            <span className="hidden sm:inline">🧾 {t.total}</span>
                            <span className="sm:hidden">🧾</span>
                          </th>
                          <th className="p-2 border-b border-r borde text-blue-400 text-xs font-medium" rowSpan={2}>
                            <span className="hidden sm:inline">{t.ahorro}</span>
                            <span className="sm:hidden">💰</span>
                          </th>
                          <th className="p-2 border-b border-r borde texto-ter text-xs font-medium hidden md:table-cell" rowSpan={2}>
                            {t.notas}
                          </th>
                          <th className="p-2 border-b borde texto-ter text-xs font-medium" rowSpan={2}>
                            {t.acciones}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {meses.map(mes => {
                          const ingresos = INGRESOS.reduce((sum, col) => sum + (mes[col.campo] || 0), 0)
                          const gastos = GASTOS.reduce((sum, col) => sum + (mes[col.campo] || 0), 0)
                          const ahorro = ingresos - gastos

                          return (
                            <tr key={mes._id} className="fondo-hover transition-colors">
                              <td className="p-2 border-b border-r borde font-medium texto text-xs whitespace-nowrap sticky left-0 fondo-tarjeta z-10">
                                {formatearMes(mes.mes, idioma)}
                              </td>

                              {INGRESOS.map(col => (
                                <td key={col.campo} className="p-2 border-b border-r borde">
                                  <CeldaEditable
                                    valor={mes[col.campo] || 0}
                                    onGuardar={(val) => actualizarCelda(mes._id, col.campo, val)}
                                    color="text-emerald-400"
                                  />
                                </td>
                              ))}

                              <td className="p-2 border-b border-r borde text-emerald-400 font-bold font-mono text-xs text-right">
                                {formatearDinero(ingresos)}
                              </td>

                              {GASTOS.map(col => (
                                <td key={col.campo} className="p-2 border-b border-r borde">
                                  <CeldaEditable
                                    valor={mes[col.campo] || 0}
                                    onGuardar={(val) => actualizarCelda(mes._id, col.campo, val)}
                                    color="text-red-400"
                                  />
                                </td>
                              ))}

                              <td className="p-2 border-b border-r borde text-red-400 font-bold font-mono text-xs text-right">
                                {formatearDinero(gastos)}
                              </td>

                              <td className={`p-2 border-b border-r borde font-bold font-mono text-xs text-right ${ahorro >= 0 ? 'text-blue-400' : 'text-orange-400'}`}>
                                {formatearDinero(ahorro)}
                              </td>

                              <td className="p-2 border-b border-r borde hidden md:table-cell">
                                <CeldaEditable
                                  valor={mes.notas || ''}
                                  onGuardar={(val) => actualizarCelda(mes._id, 'notas', val)}
                                  esTexto={true}
                                />
                              </td>

                              <td className="p-2 border-b borde text-center">
                                <div className="relative">
                                  <button
                                    onClick={(e) => { e.stopPropagation(); setMenuAbierto(menuAbierto === mes._id ? null : mes._id) }}
                                    className="w-7 h-7 rounded-lg fondo-input flex items-center justify-center cursor-pointer hover:scale-105 transition-all text-xs mx-auto"
                                  >
                                    ⋮
                                  </button>
                                  {menuAbierto === mes._id && (
                                    <div className={`absolute right-0 fondo-tarjeta border borde rounded-xl shadow-lg z-50 min-w-[180px] py-1 bottom-0`}>
                                      <button
                                        onClick={() => {
                                          const [anio, num] = mes.mes.split('-').map(Number)
                                          const sigMes = num === 12
                                            ? `${anio + 1}-01`
                                            : `${anio}-${String(num + 1).padStart(2, '0')}`
                                          crearMesConCopia(sigMes, mes._id)
                                          setMenuAbierto(null)
                                        }}
                                        className="w-full text-left px-4 py-2 text-sm texto-sec fondo-hover cursor-pointer transition-colors"
                                      >
                                        {t.duplicarAlSiguiente}
                                      </button>
                                      <button
                                        onClick={() => { eliminarMes(mes._id); setMenuAbierto(null) }}
                                        className="w-full text-left px-4 py-2 text-sm text-red-400 fondo-hover cursor-pointer transition-colors"
                                      >
                                        {t.eliminarMes}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )
                        })}

                        {/* FILA TOTALES */}
                        {meses.length > 1 && (<>
                          <tr className="font-bold">
                            <td className="p-2 border-b border-r borde text-xs texto-sec sticky left-0 fondo-tarjeta z-10">{t.totales}</td>
                            {INGRESOS.map(col => (
                              <td key={col.campo} className="p-2 border-b border-r borde text-emerald-400 font-mono text-xs text-right">
                                {formatearDinero(meses.reduce((s, m) => s + (m[col.campo] || 0), 0))}
                              </td>
                            ))}
                            <td className="p-2 border-b border-r borde text-emerald-400 font-mono text-xs text-right">
                              {formatearDinero(meses.reduce((s, m) => s + INGRESOS.reduce((si, c) => si + (m[c.campo] || 0), 0), 0))}
                            </td>
                            {GASTOS.map(col => (
                              <td key={col.campo} className="p-2 border-b border-r borde text-red-400 font-mono text-xs text-right">
                                {formatearDinero(meses.reduce((s, m) => s + (m[col.campo] || 0), 0))}
                              </td>
                            ))}
                            <td className="p-2 border-b border-r borde text-red-400 font-mono text-xs text-right">
                              {formatearDinero(meses.reduce((s, m) => s + GASTOS.reduce((sg, c) => sg + (m[c.campo] || 0), 0), 0))}
                            </td>
                            <td className="p-2 border-b border-r borde text-blue-400 font-mono text-xs text-right">
                              {formatearDinero(
                                meses.reduce((s, m) => s + INGRESOS.reduce((si, c) => si + (m[c.campo] || 0), 0), 0) -
                                meses.reduce((s, m) => s + GASTOS.reduce((sg, c) => sg + (m[c.campo] || 0), 0), 0)
                              )}
                            </td>
                            <td className="p-2 border-b border-r borde hidden md:table-cell"></td>
                            <td className="borde"></td>
                          </tr>

                          {/* FILA MEDIA */}
                          <tr className="texto-ter">
                            <td className="p-2 border-r borde text-xs sticky left-0 fondo-tarjeta z-10">{t.media}</td>
                            {INGRESOS.map(col => (
                              <td key={col.campo} className="p-2 border-r borde text-emerald-400/60 font-mono text-xs text-right">
                                {formatearDinero(meses.reduce((s, m) => s + (m[col.campo] || 0), 0) / meses.length)}
                              </td>
                            ))}
                            <td className="p-2 border-r borde text-emerald-400/60 font-mono text-xs text-right">
                              {formatearDinero(meses.reduce((s, m) => s + INGRESOS.reduce((si, c) => si + (m[c.campo] || 0), 0), 0) / meses.length)}
                            </td>
                            {GASTOS.map(col => (
                              <td key={col.campo} className="p-2 border-r borde text-red-400/60 font-mono text-xs text-right">
                                {formatearDinero(meses.reduce((s, m) => s + (m[col.campo] || 0), 0) / meses.length)}
                              </td>
                            ))}
                            <td className="p-2 border-r borde text-red-400/60 font-mono text-xs text-right">
                              {formatearDinero(meses.reduce((s, m) => s + GASTOS.reduce((sg, c) => sg + (m[c.campo] || 0), 0), 0) / meses.length)}
                            </td>
                            <td className="p-2 border-r borde text-blue-400/60 font-mono text-xs text-right">
                              {formatearDinero(
                                (meses.reduce((s, m) => s + INGRESOS.reduce((si, c) => si + (m[c.campo] || 0), 0), 0) -
                                  meses.reduce((s, m) => s + GASTOS.reduce((sg, c) => sg + (m[c.campo] || 0), 0), 0)) / meses.length
                              )}
                            </td>
                            <td className="p-2 border-r borde hidden md:table-cell"></td>
                            <td className="borde"></td>
                          </tr>
                        </>)}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>)}</>

        )}
        {importando && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
            <div className="fondo-tarjeta rounded-2xl p-8 flex flex-col items-center gap-4 shadow-xl">
              <p className="text-4xl animate-bounce">📥</p>
              <p className="texto font-semibold">{t.importando || 'Importando datos...'}</p>
              <p className="text-xs texto-ter">{t.noSalir || 'No cierres esta página'}</p>
              <div className="w-48 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full barra-importando" />
              </div>
            </div>
          </div>
        )}

      </main>
    </div>


  )
}

export default App