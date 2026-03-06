import { useReducer, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useLanguage } from '../../contexts/LanguageContext';
import MensajeError from '../control/MensajeError';

/**
 * ICONOS SVG (Componentes funcionales internos)
 */
function IconoEmail({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
        </svg>
    );
}

function IconoCandado({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
        </svg>
    );
}

function IconoOjo({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
    );
}

function IconoOjoCerrado({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
        </svg>
    );
}

/**
 * ESTADO INICIAL Y REDUCER (Gestion de formulario compleja)
 */
const initialState = {
    correo: '',
    contrasena: '',
    mensajeDeError: '',
    mostrarContrasena: false,
    enviando: false
};

function reducer(state, action) {
    switch (action.type) {
        case 'set_field':
            return { ...state, [action.field]: action.value };
        case 'set_error':
            return { ...state, mensajeDeError: action.value, enviando: false };
        case 'start_submit':
            return { ...state, enviando: true, mensajeDeError: '' };
        case 'toggle_password':
            return { ...state, mostrarContrasena: !state.mostrarContrasena };
        case 'reset_error':
            return { ...state, mensajeDeError: '' };
        default:
            return state;
    }
}

/**
 * COMPONENTE DE LOGIN
 * Proporciona la interfaz para que los usuarios accedan a su cuenta.
 */
function Login() {
    const { t } = useLanguage();
    const [state, dispatch] = useReducer(reducer, initialState);

    /**
     * Gestión del envío del formulario
     */
    async function handleSubmit(e) {
        e.preventDefault();

        // Validación básica previa
        if (!state.correo || !state.contrasena) {
            dispatch({ type: 'set_error', value: "Por favor, rellena todos los campos." });
            return;
        }

        dispatch({ type: 'start_submit' });
        try {
            const res = await fetch("/api/usuarios/login", {
                method: "POST",
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ correo: state.correo, contrasena: state.contrasena })
            });
            const data = await res.json();

            // Caso específico: Cuenta registrada pero no activada por email
            if (res.status === 403) {
                dispatch({ type: 'set_error', value: t('cuenta_no_verificada') || "Tu cuenta aún no ha sido verificada." });
                return;
            }

            if (!res.ok) {
                dispatch({ type: 'set_error', value: data.mensaje || t('error_sesion') });
                return;
            }

            // Éxito: Guardar token y redirigir
            localStorage.setItem("token", data.token);
            dispatch({ type: 'reset_error' });
            window.location = "/";
        } catch (err) {
            console.error("Error en login:", err);
            dispatch({ type: 'set_error', value: t('error_sesion') });
        }
    }

    return (
        <div className="card p-8 w-full max-w-md mx-auto">
            {/* Cabecera del formulario con Logo */}
            <div className="flex flex-col items-center mb-6">
                <Image
                    src="/logo-sorvired-2.png"
                    alt="SorviRed"
                    width={64}
                    height={64}
                    className="rounded-2xl mb-3"
                />
                <h1 className="text-accesible-2xl font-bold m-0" style={{ color: 'var(--color-texto)' }}>
                    {t('iniciar_sesion')}
                </h1>
                <p className="text-sm m-0 mt-1" style={{ color: 'var(--color-texto-secundario)' }}>
                    {t('acceder_cuenta')}
                </p>
            </div>

            {/* Alertas de error */}
            <MensajeError
                mensaje={state.mensajeDeError}
                setMensaje={(val) => dispatch({ type: 'set_field', field: 'mensajeDeError', value: val })}
            />

            <form onSubmit={handleSubmit}>
                {/* Campo: Correo Electrónico */}
                <div className="mb-4">
                    <label
                        htmlFor="correo"
                        className="flex items-center gap-2 text-sm font-semibold mb-2"
                        style={{ color: 'var(--color-texto)' }}
                    >
                        <IconoEmail className="w-5 h-5" style={{ color: '#1A56DB' }} />
                        {t('correo_electronico')}
                    </label>
                    <input
                        type="email"
                        id="correo"
                        name="correo"
                        placeholder="ejemplo@gmail.com"
                        className="input-accesible"
                        value={state.correo}
                        onChange={(e) => dispatch({ type: 'set_field', field: 'correo', value: e.target.value })}
                        required
                        autoComplete="email"
                        aria-label="Correo electrónico"
                    />
                </div>

                {/* Campo: Contraseña (con opción de ver/ocultar) */}
                <div className="mb-6">
                    <label
                        htmlFor="contrasena"
                        className="flex items-center gap-2 text-sm font-semibold mb-2"
                        style={{ color: 'var(--color-texto)' }}
                    >
                        <IconoCandado className="w-5 h-5" style={{ color: '#D97706' }} />
                        {t('contrasena')}
                    </label>
                    <div className="relative">
                        <input
                            type={state.mostrarContrasena ? "text" : "password"}
                            id="contrasena"
                            name="contrasena"
                            className="input-accesible pr-12"
                            value={state.contrasena}
                            onChange={(e) => dispatch({ type: 'set_field', field: 'contrasena', value: e.target.value })}
                            required
                            autoComplete="current-password"
                            aria-label="Contraseña"
                        />
                        <button
                            type="button"
                            onClick={() => dispatch({ type: 'toggle_password' })}
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-lg border-none bg-transparent cursor-pointer"
                            style={{ color: 'var(--color-texto-secundario)' }}
                            aria-label={state.mostrarContrasena ? t('ocultar_contrasena') : t('mostrar_contrasena')}
                        >
                            {state.mostrarContrasena
                                ? <IconoOjoCerrado className="w-5 h-5" />
                                : <IconoOjo className="w-5 h-5" />
                            }
                        </button>
                    </div>
                </div>

                {/* Botón de acción principal */}
                <button
                    type="submit"
                    disabled={state.enviando}
                    className="btn-accesible btn-primario w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {state.enviando ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            {t('enviando')}
                        </>
                    ) : (
                        t('iniciar_sesion')
                    )}
                </button>
            </form>

            {/* Footer: Alternativa para registrarse */}
            <div className="text-center mt-6">
                <p className="text-sm m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                    {t('no_tienes_cuenta')}{' '}
                    <Link
                        href="/registro"
                        className="font-semibold hover:underline"
                        style={{ color: '#059669' }}
                    >
                        {t('crear_una_cuenta')}
                    </Link>
                </p>
            </div>
        </div>
    );
}

export default Login;
