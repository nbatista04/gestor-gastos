import { createContext, useContext, useState, useEffect } from 'react'
import idiomas from './idiomas.js'

const Contexto = createContext()

export function ProveedorContexto({ children }) {
    // Idioma
    const [idioma, setIdioma] = useState(() => {
        return localStorage.getItem('idioma') || 'es'
    })

    // Tema
    const [tema, setTema] = useState(() => {
        return localStorage.getItem('tema') || 'oscuro'
    })

    const t = idiomas[idioma]

    const cambiarIdioma = (nuevoIdioma) => {
        setIdioma(nuevoIdioma)
        localStorage.setItem('idioma', nuevoIdioma)
    }

    const cambiarTema = () => {
        const nuevo = tema === 'oscuro' ? 'claro' : 'oscuro'
        setTema(nuevo)
        localStorage.setItem('tema', nuevo)
    }

    // Aplicar tema al body
    useEffect(() => {
        if (tema === 'claro') {
            document.documentElement.classList.add('tema-claro')
            document.documentElement.classList.remove('tema-oscuro')
        } else {
            document.documentElement.classList.add('tema-oscuro')
            document.documentElement.classList.remove('tema-claro')
        }
    }, [tema])

    return (
        <Contexto.Provider value={{ t, idioma, cambiarIdioma, tema, cambiarTema }}>
            {children}
        </Contexto.Provider>
    )
}

export function useApp() {
    return useContext(Contexto)
}

