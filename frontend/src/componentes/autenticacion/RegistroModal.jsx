import Image from 'next/image';
import Link from 'next/link';
import { useReducer, useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import MensajeError from '../control/MensajeError';

function IconoNombre({ className }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
        </svg>
    );
}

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

const initialState = {
    nombre: '',
    correo: '',
    contrasena: '',
    confirmarContrasena: '',
    mensajeDeError: '',
    mostrarContrasena: false,
    enviando: false,
    exito: false
};

function reducer(state, action) {
    switch (action.type) {
        case 'set_field':
            return { ...state, [action.field]: action.value };
        case 'set_error':
            return { ...state, mensajeDeError: action.value, enviando: false };
        case 'start_submit':
            return { ...state, enviando: true, mensajeDeError: '' };
        case 'submit_success':
            return { ...state, enviando: false, exito: true };
        case 'toggle_password':
            return { ...state, mostrarContrasena: !state.mostrarContrasena };
        default:
            return state;
    }
}

function RegistroModal() {
    const { t } = useLanguage();
    const [state, dispatch] = useReducer(reducer, initialState);

    async function handleSubmit(e) {
        e.preventDefault();

        if (!state.nombre || !state.correo || !state.contrasena || !state.confirmarContrasena) {
            dispatch({ type: 'set_error', value: t('rellena_campos') || "Por favor, rellena todos los campos." });
            return;
        }

        if (state.contrasena !== state.confirmarContrasena) {
            dispatch({ type: 'set_error', value: t('contrasenas_no_coinciden') || "Las contraseñas no coinciden." });
            return;
        }

        const regexContrasena = /^(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>]).{8,}$/;
        if (!regexContrasena.test(state.contrasena)) {
            dispatch({ type: 'set_error', value: t('error_contrasena_requisitos') });
            return;
        }

        dispatch({ type: 'start_submit' });
        try {
            const res = await fetch("/api/usuarios/registrar", {
                method: "POST",
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nombre: state.nombre,
                    correo: state.correo,
                    contrasena: state.contrasena
                })
            });
            const data = await res.json();

            if (!res.ok) {
                dispatch({ type: 'set_error', value: data.mensaje || t('error_registro') });
                return;
            }

            dispatch({ type: 'submit_success' });
        } catch (err) {
            console.error("Error:", err);
            dispatch({ type: 'set_error', value: t('error_registro') });
        }
    }

    if (state.exito) {
        return (
            <div className="card p-8 w-full max-w-md mx-auto text-center animate-entrada">
                <div className="w-20 h-20 bg-exito-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <span className="text-4xl text-exito-500">📧</span>
                </div>
                <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-texto)' }}>
                    {t('verificar_correo')}
                </h1>
                <p className="text-sm leading-relaxed mb-8" style={{ color: 'var(--color-texto-secundario)' }}>
                    {t('mensaje_verificacion_enviado', { correo: state.correo })}
                </p>
                <div className="flex flex-col gap-3">
                    <Link href="/login" className="btn-accesible btn-primario w-full">
                        {t('ir_a_login')}
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="card p-8 w-full max-w-md mx-auto">
            {/* Logo */}
            <div className="flex flex-col items-center mb-6">
                <Image
                    src="/logo-sorvired-2.png"
                    alt="SorviRed"
                    width={64}
                    height={64}
                    className="rounded-2xl mb-3"
                />
                <h1 className="text-accesible-2xl font-bold m-0" style={{ color: 'var(--color-texto)' }}>
                    {t('unete_comunidad')}
                </h1>
                <p className="text-sm m-0 mt-1" style={{ color: 'var(--color-texto-secundario)' }}>
                    {t('crear_perfil')}
                </p>
            </div>

            <MensajeError
                mensaje={state.mensajeDeError}
                setMensaje={(val) => dispatch({ type: 'set_field', field: 'mensajeDeError', value: val })}
            />

            <form onSubmit={handleSubmit}>
                <div className="mb-4">
                    <label htmlFor="nombre" className="flex items-center gap-2 text-sm font-semibold mb-2" style={{ color: 'var(--color-texto)' }}>
                        <IconoNombre className="w-5 h-5" style={{ color: '#059669' }} />
                        {t('nombre_completo')}
                    </label>
                    <input
                        type="text"
                        id="nombre"
                        placeholder="Juan Pérez"
                        className="input-accesible"
                        value={state.nombre}
                        onChange={(e) => dispatch({ type: 'set_field', field: 'nombre', value: e.target.value })}
                        required
                        aria-label="Nombre completo"
                    />
                </div>

                <div className="mb-4">
                    <label htmlFor="correo" className="flex items-center gap-2 text-sm font-semibold mb-2" style={{ color: 'var(--color-texto)' }}>
                        <IconoEmail className="w-5 h-5" style={{ color: '#1A56DB' }} />
                        {t('correo_electronico')}
                    </label>
                    <input
                        type="email"
                        id="correo"
                        placeholder="ejemplo@gmail.com"
                        className="input-accesible"
                        value={state.correo}
                        onChange={(e) => dispatch({ type: 'set_field', field: 'correo', value: e.target.value })}
                        required
                        aria-label="Correo electrónico"
                    />
                </div>

                <div className="mb-4">
                    <label htmlFor="contrasena" className="flex items-center gap-2 text-sm font-semibold mb-2" style={{ color: 'var(--color-texto)' }}>
                        <IconoCandado className="w-5 h-5" style={{ color: '#D97706' }} />
                        {t('contrasena')}
                    </label>
                    <div className="relative">
                        <input
                            type={state.mostrarContrasena ? "text" : "password"}
                            id="contrasena"
                            className="input-accesible pr-12"
                            value={state.contrasena}
                            onChange={(e) => dispatch({ type: 'set_field', field: 'contrasena', value: e.target.value })}
                            required
                            aria-label="Contraseña"
                        />
                        <button
                            type="button"
                            onClick={() => dispatch({ type: 'toggle_password' })}
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-lg border-none bg-transparent cursor-pointer"
                            style={{ color: 'var(--color-texto-secundario)' }}
                            aria-label={state.mostrarContrasena ? t('ocultar_contrasena') : t('mostrar_contrasena')}
                        >
                            {state.mostrarContrasena ? <IconoOjoCerrado className="w-5 h-5" /> : <IconoOjo className="w-5 h-5" />}
                        </button>
                    </div>
                </div>

                <div className="mb-6">
                    <label htmlFor="confirmarContrasena" className="flex items-center gap-2 text-sm font-semibold mb-2" style={{ color: 'var(--color-texto)' }}>
                        <IconoCandado className="w-5 h-5" style={{ color: '#DC2626' }} />
                        {t('confirmar_contrasena')}
                    </label>
                    <input
                        type={state.mostrarContrasena ? "text" : "password"}
                        id="confirmarContrasena"
                        className="input-accesible"
                        value={state.confirmarContrasena}
                        onChange={(e) => dispatch({ type: 'set_field', field: 'confirmarContrasena', value: e.target.value })}
                        required
                        aria-label="Confirmar contraseña"
                    />
                </div>

                <button
                    type="submit"
                    disabled={state.enviando}
                    className="btn-accesible btn-exito w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {state.enviando ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            {t('enviando')}
                        </>
                    ) : (
                        t('registrarse')
                    )}
                </button>
            </form>

            <div className="text-center mt-6">
                <p className="text-sm m-0" style={{ color: 'var(--color-texto-secundario)' }}>
                    {t('ya_tienes_cuenta')}{' '}
                    <Link href="/login" className="font-semibold hover:underline" style={{ color: '#1A56DB' }}>
                        {t('iniciar_sesion')}
                    </Link>
                </p>
            </div>
        </div>
    );
}

export default RegistroModal;
